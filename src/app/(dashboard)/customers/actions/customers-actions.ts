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

export const customersService = {
  /**
   * READ: Fetch all customers from Supabase
   */
  async getAll(): Promise<Customer[]> {
    const profile = await authService.getProfile();
    const businessId = profile?.businessId;

    if (!businessId) {
      return [];
    }

    const { data, error } = await supabase
      .from("Customers")
      .select("*")
      .eq("business_ref", businessId)
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return (data || []).map((c) => ({
      id: String(c.id),
      name: c.customer_name || c.full_name || "Guest",
      phone: c.customer_phone || c.phone || "-",
      totalBookings: 0,
      totalSpent: 0,
      lastVisit: "Recent",
      status: "Active",
    }));
  },

  /**
   * READ: Fetch a single customer by UUID
   */
  async getById(id: string) {
    const { data, error } = await supabase
      .from("Customers")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      throw new Error(error.message);
    }
    return data;
  },

  /**
   * CREATE: Insert a new customer into Supabase
   */
  async create(dto: CreateCustomerDTO): Promise<Customer> {
    const profile = await authService.getProfile();
    const businessId = profile?.businessId;

    const payload: any = {
      customer_name: dto.fullName.trim(),
      customer_phone: dto.phone?.trim() || null,
      customer_email: dto.email?.trim() || null,
    };

    if (businessId) {
      payload.business_ref = businessId;
    }

    const { data, error } = await supabase
      .from("Customers")
      .insert([payload])
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return {
      id: data.id,
      name: data.customer_name || data.full_name,
      phone: data.customer_phone || data.phone || "-",
      totalBookings: 0,
      totalSpent: 0,
      lastVisit: "Just now",
      status: "Active",
    };
  },

  /**
   * UPDATE: Modify an existing customer record
   */
  async update(id: string, dto: UpdateCustomerDTO): Promise<Customer> {
    const payload: Record<string, any> = {};
    if (dto.fullName !== undefined) payload.customer_name = dto.fullName.trim();
    if (dto.email !== undefined) payload.customer_email = dto.email.trim();
    if (dto.phone !== undefined) payload.customer_phone = dto.phone.trim();

    const { data, error } = await supabase
      .from("Customers")
      .update(payload)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return {
      id: data.id,
      name: data.customer_name || data.full_name,
      phone: data.customer_phone || data.phone || "-",
      totalBookings: 0,
      totalSpent: 0,
      lastVisit: "Recent",
      status: (dto.status || "Active"),
    };
  },

  /**
   * DELETE: Remove a customer record from Supabase
   */
  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from("Customers")
      .delete()
      .eq("id", id);

    if (error) {
      throw new Error(error.message);
    }
  },
};

