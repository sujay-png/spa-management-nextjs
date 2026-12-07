import { supabase } from "@/lib/supabase-browser";
import { ServiceItem, ServiceOption } from "@/models/types";
import { authService } from "@/app/(auth)/login/actions/auth-actions";
import { mockServices } from "@/data/services";

export interface CreateServiceDTO {
  name: string;
  category: string;
  description: string;
  options: ServiceOption[];
}

export interface UpdateServiceDTO {
  name?: string;
  category?: string;
  description?: string;
  options?: ServiceOption[];
}

/**
 * Normalizes service titles by stripping trailing duration tags like
 * " - 120 min", " - 60 min", "(90 mins)", so they merge under one clean title.
 */
function cleanServiceName(rawName: string): { baseName: string; duration?: number } {
  const trimmed = rawName.trim();
  const match = trimmed.match(/[\s\-_(]+(\d+)\s*mins?[\s)]*$/i);
  let duration: number | undefined;
  let baseName = trimmed;

  if (match) {
    duration = parseInt(match[1], 10);
    baseName = trimmed.slice(0, match.index).trim();
  }

  baseName = baseName.replace(/[\s\-_]+$/, "").trim();

  return { baseName, duration };
}

/**
 * Groups raw database rows by base service name so multi-duration tiers
 * (e.g. 60, 90, 120 min) appear as options inside the same card/tile.
 */
function groupServiceRows(rows: any[]): ServiceItem[] {
  const map = new Map<string, ServiceItem>();

  for (const item of rows) {
    const rawName = (item.service_name || item.name || "Untitled Treatment").trim();
    const { baseName, duration: nameDuration } = cleanServiceName(rawName);
    const key = baseName.toLowerCase();

    // Determine duration: preference to duration in name suffix or duration column
    let dur = 60;
    if (nameDuration) {
      dur = nameDuration;
    } else if (typeof item.duration === "number") {
      dur = item.duration;
    } else if (typeof item.duration === "string") {
      const match = item.duration.match(/\d+/);
      if (match) dur = parseInt(match[0], 10);
    }

    const price = Number(item.price) || 0;
    const desc = (item.description || "").replace(/<!--OPTIONS:.*?-->/g, "").trim();
    const category = item.designation || item.category || "General";

    if (!map.has(key)) {
      map.set(key, {
        id: String(item.id),
        name: baseName,
        category,
        description: desc,
        options: [{ duration: dur, price }],
      });
    } else {
      const existing = map.get(key)!;
      const optIndex = existing.options.findIndex((o) => o.duration === dur);
      if (optIndex === -1) {
        existing.options.push({ duration: dur, price });
        existing.options.sort((a, b) => a.duration - b.duration);
      } else if (price > 0 && existing.options[optIndex].price === 0) {
        existing.options[optIndex].price = price;
      }

      if (!existing.description && desc) {
        existing.description = desc;
      }
    }
  }

  return Array.from(map.values());
}

function normalizeKey(str: string): string {
  return str
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/[^a-z0-9]/g, "");
}

const PDF_NAME_ALIASES: Record<string, string> = {
  watermeloncleanup: "watermelon",
  strawberrycleanup: "strawberry",
  birghteningdetanpedicure: "brighteningdetanpedicure",
  destressresfreshment: "destressrefreshment",
  tandemfourhandstherapy: "tandem",
  tandemfourshandstherapy: "tandem",
};

/**
 * Filters out unwanted services not present in the Ira Spa PDF menu
 * and sorts the remaining services into the exact PDF order.
 */
function alignWithPdfCatalog(grouped: ServiceItem[]): ServiceItem[] {
  const canonicalOrder = mockServices.map((s, index) => ({
    index,
    item: s,
    norm: normalizeKey(s.name),
  }));

  const matchedMap = new Map<number, ServiceItem>();
  const unmatched: ServiceItem[] = [];

  for (const svc of grouped) {
    let norm = normalizeKey(svc.name);
    if (PDF_NAME_ALIASES[norm]) {
      norm = PDF_NAME_ALIASES[norm];
    }

    const found = canonicalOrder.find(
      (c) => c.norm === norm || (norm.length >= 5 && (c.norm.includes(norm) || norm.includes(c.norm)))
    );

    if (found) {
      const existing = matchedMap.get(found.index);
      if (!existing) {
        matchedMap.set(found.index, {
          ...svc,
          name: found.item.name,
          category: found.item.category,
          description: svc.description || found.item.description,
        });
      } else {
        for (const opt of svc.options) {
          if (!existing.options.some((o) => o.duration === opt.duration)) {
            existing.options.push(opt);
          }
        }
        existing.options.sort((a, b) => a.duration - b.duration);
      }
    } else {
      unmatched.push(svc);
    }
  }

  if (matchedMap.size === 0 && unmatched.length === 0) {
    return mockServices;
  }

  const ordered = Array.from(matchedMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map((entry) => entry[1]);

  return [...ordered, ...unmatched];
}

export const servicesService = {
  /**
   * READ: Fetch all services from Supabase (or fallback to catalog if unseeded)
   */
  async getAll(): Promise<ServiceItem[]> {
    const profile = await authService.getProfile();
    const businessId = profile?.businessId;

    if (!businessId) {
      return mockServices;
    }

    const { data, error } = await supabase
      .from("services")
      .select("*")
      .eq("business_ref", businessId)
      .order("created_at", { ascending: false });

    if (error) {
      console.warn("Could not fetch services from database, using catalog:", error.message);
      return mockServices;
    }

    if (!data || data.length === 0) {
      return mockServices;
    }

    return alignWithPdfCatalog(groupServiceRows(data));
  },

  /**
   * READ: Fetch a single service by ID
   */
  async getById(id: string): Promise<ServiceItem> {
    const { data, error } = await supabase
      .from("services")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      throw new Error(error.message);
    }

    const { baseName } = cleanServiceName(data.service_name || "Untitled");

    return {
      id: String(data.id),
      name: baseName,
      category: data.designation || "General",
      description: data.description || "",
      options: [{ duration: Number(data.duration) || 60, price: Number(data.price) || 0 }],
    };
  },

  /**
   * CREATE: Insert a new service (and duration options) into Supabase
   */
  async create(dto: CreateServiceDTO): Promise<ServiceItem> {
    const profile = await authService.getProfile();
    const businessId = profile?.businessId;

    const options = dto.options && dto.options.length > 0
      ? dto.options
      : [{ duration: 60, price: 2000 }];

    const baseName = dto.name.trim();

    // Prepare rows for each duration/pricing tier matching Supabase columns.
    // When multiple tiers exist, suffix each with " - <duration> min" so (business_ref, service_name) stays unique;
    // cleanServiceName() strips the suffix on read to group tiers under one service card.
    const rows = options.map((opt) => ({
      service_name: options.length > 1 ? `${baseName} - ${opt.duration} min` : baseName,
      designation: dto.category.trim(),
      description: dto.description.trim(),
      duration: `${opt.duration} min`,
      price: opt.price,
      business_ref: businessId || null,
    }));

    const { data, error } = await supabase
      .from("services")
      .insert(rows)
      .select();

    if (error) {
      if (error.code === "23505" || error.message.includes("services_business_name_idx")) {
        throw new Error(`A service named "${baseName}" already exists.`);
      }
      throw new Error(error.message);
    }

    const createdId = data && data[0] ? String(data[0].id) : `srv-${Date.now()}`;

    return {
      id: createdId,
      name: dto.name.trim(),
      category: dto.category.trim(),
      description: dto.description.trim(),
      options,
    };
  },

  /**
   * UPDATE: Modify an existing service in Supabase
   */
  async update(id: string, dto: UpdateServiceDTO): Promise<ServiceItem> {
    const { data: targetRow, error: targetErr } = await supabase
      .from("services")
      .select("*")
      .eq("id", id)
      .single();

    if (targetErr || !targetRow) {
      throw new Error(targetErr?.message || "Service not found");
    }

    const { baseName: oldBaseName } = cleanServiceName(targetRow.service_name || "");
    const nextBaseName = dto.name !== undefined ? dto.name.trim() : oldBaseName;
    const nextCategory =
      dto.category !== undefined ? dto.category.trim() : targetRow.designation;
    const nextDescription =
      dto.description !== undefined
        ? dto.description.trim()
        : targetRow.description || "";

    if (dto.options && dto.options.length > 0) {
      let query = supabase
        .from("services")
        .select("id, service_name, duration, price")
        .order("id", { ascending: true });

      if (targetRow.business_ref !== null && targetRow.business_ref !== undefined) {
        query = query.eq("business_ref", targetRow.business_ref);
      } else {
        query = query.is("business_ref", null);
      }

      const { data: allBizRows, error: listErr } = await query;
      if (listErr) {
        throw new Error(listErr.message);
      }

      const siblingRows = (allBizRows || []).filter(
        (r: any) =>
          cleanServiceName(r.service_name || "").baseName.toLowerCase() ===
          oldBaseName.toLowerCase()
      );
      const rowsToSync = siblingRows.length > 0 ? siblingRows : [targetRow];

      // Match options by existing duration first so unchanged tiers keep their row ID
      const remainingRows = [...rowsToSync];
      const matchedPairs: { opt: ServiceOption; row?: any }[] = dto.options.map(
        (opt) => {
          const idx = remainingRows.findIndex((r) => {
            const parsedDur =
              parseInt(String(r.duration || ""), 10) ||
              cleanServiceName(r.service_name || "").duration;
            return parsedDur === opt.duration;
          });
          if (idx !== -1) {
            const [row] = remainingRows.splice(idx, 1);
            return { opt, row };
          }
          return { opt };
        }
      );

      for (const pair of matchedPairs) {
        if (!pair.row && remainingRows.length > 0) {
          pair.row = remainingRows.shift();
        }
      }

      // Delete any leftover rows if durations were removed
      if (remainingRows.length > 0) {
        const idsToDelete = remainingRows.map((r) => r.id);
        const { error: delErr } = await supabase
          .from("services")
          .delete()
          .in("id", idsToDelete);
        if (delErr) {
          throw new Error(delErr.message);
        }
      }

      const rowsToInsert: Record<string, any>[] = [];

      for (const { opt, row } of matchedPairs) {
        const rowName =
          dto.options.length > 1
            ? `${nextBaseName} - ${opt.duration} min`
            : nextBaseName;

        if (row) {
          const { error: updErr } = await supabase
            .from("services")
            .update({
              service_name: rowName,
              designation: nextCategory,
              description: nextDescription,
              duration: `${opt.duration} min`,
              price: opt.price,
            })
            .eq("id", row.id);

          if (updErr) {
            if (
              updErr.code === "23505" ||
              updErr.message.includes("services_business_name_idx")
            ) {
              throw new Error(`A service named "${nextBaseName}" already exists.`);
            }
            throw new Error(updErr.message);
          }
        } else {
          rowsToInsert.push({
            service_name: rowName,
            designation: nextCategory,
            description: nextDescription,
            duration: `${opt.duration} min`,
            price: opt.price,
            business_ref: targetRow.business_ref ?? null,
          });
        }
      }

      if (rowsToInsert.length > 0) {
        const { error: insErr } = await supabase
          .from("services")
          .insert(rowsToInsert);
        if (insErr) {
          if (
            insErr.code === "23505" ||
            insErr.message.includes("services_business_name_idx")
          ) {
            throw new Error(`A service named "${nextBaseName}" already exists.`);
          }
          throw new Error(insErr.message);
        }
      }

      const keptOriginalId = matchedPairs.some(
        (p) => p.row && String(p.row.id) === String(id)
      );
      const returnId = keptOriginalId
        ? String(id)
        : String(matchedPairs.find((p) => p.row)?.row?.id ?? id);

      return {
        id: returnId,
        name: nextBaseName,
        category: nextCategory,
        description: nextDescription,
        options: [...dto.options].sort((a, b) => a.duration - b.duration),
      };
    }

    const { data, error } = await supabase
      .from("services")
      .update({
        service_name: nextBaseName,
        designation: nextCategory,
        description: nextDescription,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    const { baseName } = cleanServiceName(data.service_name);

    return {
      id: String(data.id),
      name: baseName,
      category: data.designation,
      description: data.description || "",
      options: [{ duration: 60, price: Number(data.price) || 0 }],
    };
  },

  /**
   * DELETE: Remove all service option rows for a service from Supabase
   */
  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from("services")
      .delete()
      .eq("id", id);

    if (error) {
      throw new Error(error.message);
    }
  },
};
