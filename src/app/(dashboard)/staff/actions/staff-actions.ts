import { supabase } from "@/lib/supabase-browser";
import { StaffMember, StaffStatus } from "@/models/types";
import { authService } from "@/app/(auth)/login/actions/auth-actions";

export interface CreateStaffDTO {
  name: string;
  role: string;
  department: string;
  email: string;
  phone: string;
  status: StaffStatus;
}

export interface UpdateStaffDTO {
  name?: string;
  role?: string;
  department?: string;
  email?: string;
  phone?: string;
  status?: StaffStatus;
}

export const staffService = {
  /**
   * READ: Fetch all staff members from Supabase
   */
  async getAll(): Promise<StaffMember[]> {
    const profile = await authService.getProfile();
    const businessId = profile?.businessId;

    if (!businessId) {
      return [];
    }

    const { data, error } = await supabase
      .from("Therapist")
      .select("*")
      .eq("business_ref", businessId)
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return (data || []).map((item) => ({
      id: String(item.id),
      name: item.name,
      role: item.role || "Therapist",
      department: item.department || "General",
      email: item.email || "",
      phone: item.phone || "",
      status: (item.status as StaffStatus) || "Active",
      appointmentsCount: item.appointments_count || 0,
    }));
  },

  /**
   * READ: Fetch a single staff member by UUID
   */
  async getById(id: string): Promise<StaffMember> {
    const { data, error } = await supabase
      .from("Therapist")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return {
      id: data.id,
      name: data.name,
      role: data.role || "Therapist",
      department: data.department || "General",
      email: data.email || "",
      phone: data.phone || "",
      status: (data.status as StaffStatus) || "Active",
      appointmentsCount: data.appointments_count || 0,
    };
  },

  /**
   * CREATE: Insert a new staff member into Supabase
   */
  async create(dto: CreateStaffDTO): Promise<StaffMember> {
    const profile = await authService.getProfile();
    const businessId = profile?.businessId;

    const payload: any = {
      name: dto.name.trim(),
      email: dto.email.trim(),
      phone: dto.phone.trim(),
    };

    if (businessId) {
      payload.business_ref = businessId;
    }

    const { data, error } = await supabase
      .from("Therapist")
      .insert([payload])
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return {
      id: data.id,
      name: data.name,
      role: dto.role || "Therapist",
      department: dto.department || "General",
      email: data.email || "",
      phone: data.phone || "",
      status: dto.status || "Active",
      appointmentsCount: 0,
    };
  },

  /**
   * UPDATE: Modify an existing staff member in Supabase
   */
  async update(id: string, dto: UpdateStaffDTO): Promise<StaffMember> {
    const payload: Record<string, any> = {};
    if (dto.name !== undefined) payload.name = dto.name.trim();
    if (dto.email !== undefined) payload.email = dto.email.trim();
    if (dto.phone !== undefined) payload.phone = dto.phone.trim();

    const { data, error } = await supabase
      .from("Therapist")
      .update(payload)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return {
      id: data.id,
      name: data.name,
      role: dto.role || "Therapist",
      department: dto.department || "General",
      email: data.email || "",
      phone: data.phone || "",
      status: (dto.status as StaffStatus) || "Active",
      appointmentsCount: 0,
    };
  },

  /**
   * DELETE: Remove a staff member from Supabase
   */
  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from("Therapist")
      .delete()
      .eq("id", id);

    if (error) {
      throw new Error(error.message);
    }
  },
};

