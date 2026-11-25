import { supabase } from "@/lib/supabase-browser";
import { StoreDetails, UserBusinessDetails } from "@/models/types";

export const authService = {
  /**
   * 1. LOGIN: Authenticate user with Supabase GoTrue Auth
   */

   async login(email: string, password: string) {
    const cleanEmail = email.trim().toLowerCase();

    // 1. Authenticate credentials with Supabase GoTrue
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (authError || !authData.user) {
      throw new Error(authError?.message || "Invalid login credentials");
    }

    // 2. Check if this user exists in Useraccount and has an assigned business
    const { data: userAccount, error: accountError } = await supabase
      .from("Useraccount")
      .select('id, "user_businessRef"')
      .eq("id", authData.user.id)
      .maybeSingle();

    if (accountError) {
      await supabase.auth.signOut();
      throw new Error("Failed to verify user account: " + accountError.message);
    }

    // 3. CASE B CHECK: If no business is assigned, immediately kick them out!
    if (!userAccount || !userAccount.user_businessRef) {
      await supabase.auth.signOut();
      throw new Error("Access Denied: No spa business is assigned to this account.");
    }

    return authData;
  },

  /**
   * 2. GET LOGIN DETAILS: Fetch basic authenticated user profile
   */
  async getLoginDetails() {
    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user) {
      return null;
    }

    const user = data.user;
    const email = user.email || "";
    const name = user.user_metadata?.full_name || email.split("@")[0] || "User";

    return {
      userId: user.id,
      email,
      name,
    };
  },


   /**
   * 3. GET USER & BUSINESS DETAILS: 
   * Reads Useraccount (membership) -> then reads Store (business profile)
   */
  async getUserAndBusinessDetails(): Promise<UserBusinessDetails | null> {
    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData.user) {
      return null;
    }

    const user = authData.user;
    const fallbackEmail = user.email || "";

    // Step A: Read Useraccount to find this user's specific business ID
    const { data: userAccount } = await supabase
      .from("Useraccount")
      .select('id, user_name, user_email, user_phone, "user_businessRef"')
      .eq("id", user.id)
      .maybeSingle();

    const businessId = userAccount?.user_businessRef;

    // Step B: If no business ID is assigned, return fallback
    if (!businessId) {
      return {
        userId: user.id,
        email: fallbackEmail,
        name: userAccount?.user_name || "User",
        businessName: "Spa Management",
      };
    }

    // Step C: Fetch the exact Store row for this business ID (Store 4 for Box A)
    const { data: storeData } = await supabase
      .from("Store")
      .select("*")
      .eq("id", businessId)
      .maybeSingle();

    return {
      businessId: storeData?.id ? Number(storeData.id) : businessId,
      userId: user.id,
      email: userAccount?.user_email || fallbackEmail,
      name: userAccount?.user_name || "User",
      businessName: storeData?.business_name || "Spa Management",
      businessPhone: storeData?.business_phone || undefined,
      businessGst: storeData?.business_gst ?? null,
      businessInfo: storeData?.business_info || undefined,
      address: storeData?.address || undefined,
      businessLogo: storeData?.business_logo ?? null,
      industryType: storeData?.industry_type || "spa",
      checkInTime: storeData?.check_in_time || "14:00",
      checkOutTime: storeData?.check_out_time || "11:00",
      timezone: storeData?.timezone || "Asia/Kolkata",
      websiteBookingEnabled: storeData?.website_booking_enabled ?? false,
    };
  },

  /**
   * 4. GET STORE BY ID:
   * Directly queries the "Store" table using its primary key (id).
   */
  async getStoreById(storeId: number | string): Promise<StoreDetails | null> {
    const numericId = typeof storeId === "string" ? parseInt(storeId, 10) : storeId;
    if (isNaN(numericId)) return null;

    const { data, error } = await supabase
      .from("Store")
      .select("*")
      .eq("id", numericId)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    return {
      id: Number(data.id),
      reference: data.reference,
      businessName: data.business_name || "Spa Management",
      businessPhone: data.business_phone,
      businessGst: data.business_gst,
      businessInfo: data.business_info,
      businessLogo: data.business_logo,
      industryType: data.industry_type || "spa",
      address: data.address,
      checkInTime: data.check_in_time || "14:00",
      checkOutTime: data.check_out_time || "11:00",
      timezone: data.timezone || "Asia/Kolkata",
      websiteBookingEnabled: data.website_booking_enabled ?? false,
      createdAt: data.created_at,
    };
  },

  /**
   * Alias for getUserAndBusinessDetails for clean controller consumption
   */
  async getProfile(): Promise<UserBusinessDetails | null> {
    return this.getUserAndBusinessDetails();
  },
  /**
   * 4. LOGOUT: Terminate active Supabase session
   */
  async logout() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new Error(error.message);
    }
  },
};
