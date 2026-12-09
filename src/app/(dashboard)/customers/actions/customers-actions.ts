import { supabase } from "@/lib/supabase-browser";
import { Customer } from "@/models/types";
import { authService } from "@/app/(auth)/login/actions/auth-actions";

export interface CreateCustomerDTO {
  fullName: string;
  email?: string;
  phone?: string;
  notes?: string;
}

export interface UpdateCustomerDTO {
  fullName?: string;
  email?: string;
  phone?: string;
  notes?: string;
  status?: "Active" | "Inactive";
}

function normalizePhone(phone: unknown): string {
  if (typeof phone !== "string" && typeof phone !== "number") return "";
  const digits = String(phone).replace(/\D/g, "");
  // Compare last 10 digits when available so +91 / 0 prefixes match
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function normalizeName(name: unknown): string {
  if (typeof name !== "string") return "";
  return name.trim().toLowerCase();
}

export const customersService = {
  /**
   * READ: Fetch all customers from `clients` table and count their bookings from `Booking`
   */
  async getAll(): Promise<Customer[]> {
    const profile = await authService.getProfile();
    const businessId = profile?.businessId;

    if (!businessId) {
      return [];
    }

    const [clientsRes, bookingsRes] = await Promise.all([
      supabase
        .from("clients")
        .select("id, name, phone, email, date, created_at")
        .eq("business_ref", businessId)
        .order("created_at", { ascending: false }),
      supabase
        .from("Booking")
        .select("*, joined_customer:Customers(customer_name, customer_phone)")
        .eq("business_ref", businessId),
    ]);

    if (clientsRes.error) {
      throw new Error(clientsRes.error.message);
    }
    if (bookingsRes.error) {
      throw new Error(bookingsRes.error.message);
    }

    // Count bookings and sum spend per normalized phone and per normalized name
    const bookingsByPhone = new Map<string, { count: number; spent: number; lastDate: string }>();
    const bookingsByName = new Map<string, { count: number; spent: number; lastDate: string }>();

    for (const b of bookingsRes.data || []) {
      const joined = (b as any).joined_customer;
      const rawPhone =
        joined?.customer_phone ||
        (b as any).cust_phno ||
        (b as any).phone ||
        (b as any).customer_phone;
      const rawName =
        joined?.customer_name ||
        (typeof (b as any).customer_ref === "string" && !(b as any).customer_ref.match(/^\d+$/)
          ? (b as any).customer_ref
          : null) ||
        (b as any).customer_name;

      const phoneKey = normalizePhone(rawPhone);
      const nameKey = normalizeName(rawName);
      const amount = Number((b as any).total_amount || (b as any).rate || 0);
      const rawDate = (b as any).available_slot || (b as any).start_time || (b as any).created_at;
      const dateStr = rawDate ? new Date(rawDate).toISOString().split("T")[0] : "";

      if (phoneKey) {
        const entry = bookingsByPhone.get(phoneKey) || { count: 0, spent: 0, lastDate: "" };
        entry.count += 1;
        entry.spent += amount;
        if (dateStr > entry.lastDate) entry.lastDate = dateStr;
        bookingsByPhone.set(phoneKey, entry);
      }

      if (nameKey) {
        const entry = bookingsByName.get(nameKey) || { count: 0, spent: 0, lastDate: "" };
        entry.count += 1;
        entry.spent += amount;
        if (dateStr > entry.lastDate) entry.lastDate = dateStr;
        bookingsByName.set(nameKey, entry);
      }
    }

    // Deduplicate repeated intake rows in `clients` by phone (fallback: name)
    const seenKeys = new Set<string>();
    const customers: Customer[] = [];

    for (const c of clientsRes.data || []) {
      const phoneKey = normalizePhone(c.phone);
      const nameKey = normalizeName(c.name);
      const dedupeKey = phoneKey ? `p:${phoneKey}` : nameKey ? `n:${nameKey}` : `id:${c.id}`;

      if (seenKeys.has(dedupeKey)) {
        continue;
      }
      seenKeys.add(dedupeKey);

      const bookingStats =
        (phoneKey ? bookingsByPhone.get(phoneKey) : undefined) ||
        (nameKey ? bookingsByName.get(nameKey) : undefined);

      const clientDate =
        c.date ||
        (c.created_at ? new Date(c.created_at).toISOString().split("T")[0] : "");
      const lastVisit = bookingStats?.lastDate || clientDate || "Recent";

      customers.push({
        id: String(c.id),
        name: c.name || "Guest",
        phone: c.phone || "-",
        totalBookings: bookingStats?.count ?? 0,
        totalSpent: bookingStats?.spent ?? 0,
        lastVisit,
        status: "Active",
      });
    }

    return customers;
  },

  /**
   * READ: Fetch a single customer by ID from `clients`
   */
  async getById(id: string) {
    const { data, error } = await supabase
      .from("clients")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      throw new Error(error.message);
    }
    return data;
  },

  /**
   * CREATE: Insert a new customer into `clients`
   */
  async create(dto: CreateCustomerDTO): Promise<Customer> {
    const profile = await authService.getProfile();
    const businessId = profile?.businessId;

    const payload: Record<string, any> = {
      name: dto.fullName.trim(),
      phone: dto.phone?.trim() || null,
      email: dto.email?.trim() || null,
    };

    if (businessId) {
      payload.business_ref = businessId;
    }

    const { data, error } = await supabase
      .from("clients")
      .insert([payload])
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return {
      id: String(data.id),
      name: data.name || "Guest",
      phone: data.phone || "-",
      totalBookings: 0,
      totalSpent: 0,
      lastVisit: "Just now",
      status: "Active",
    };
  },

  /**
   * UPDATE: Modify an existing customer record in `clients`
   */
  async update(id: string, dto: UpdateCustomerDTO): Promise<Customer> {
    const payload: Record<string, any> = {};
    if (dto.fullName !== undefined) payload.name = dto.fullName.trim();
    if (dto.email !== undefined) payload.email = dto.email.trim();
    if (dto.phone !== undefined) payload.phone = dto.phone.trim();

    const { data, error } = await supabase
      .from("clients")
      .update(payload)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return {
      id: String(data.id),
      name: data.name || "Guest",
      phone: data.phone || "-",
      totalBookings: 0,
      totalSpent: 0,
      lastVisit: "Recent",
      status: dto.status || "Active",
    };
  },

  /**
   * DELETE: Remove a customer record from `clients`
   */
  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from("clients")
      .delete()
      .eq("id", id);

    if (error) {
      throw new Error(error.message);
    }
  },
};

