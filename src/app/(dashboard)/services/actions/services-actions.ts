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
    }
  }

  if (matchedMap.size === 0) {
    return mockServices;
  }

  return Array.from(matchedMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map((entry) => entry[1]);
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

    // Prepare rows for each duration/pricing tier matching Supabase columns
    const rows = options.map((opt) => ({
      service_name: dto.name.trim(),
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
    const updatePayload: Record<string, any> = {};
    if (dto.name !== undefined) updatePayload.service_name = dto.name.trim();
    if (dto.category !== undefined) updatePayload.designation = dto.category.trim();
    if (dto.description !== undefined) updatePayload.description = dto.description.trim();

    if (dto.options && dto.options.length > 0) {
      updatePayload.price = dto.options[0].price;
      updatePayload.duration = `${dto.options[0].duration} min`;
    }

    const { data, error } = await supabase
      .from("services")
      .update(updatePayload)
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
      options: dto.options || [{ duration: 60, price: Number(data.price) || 0 }],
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
