export interface LoginFormValues {
  email: string;
  password: string;
}

export interface LoginFormErrors {
  email?: string;
  password?: string;
}

export type StoreIndustryType = "spa" | "hotel" | "hotel_spa";

export interface StoreDetails {
  id: number;
  reference?: string | null;
  businessName: string;
  businessPhone?: string | null;
  businessGst?: string | null;
  businessInfo?: string | null;
  businessLogo?: string | null;
  industryType?: StoreIndustryType | string;
  address?: string | null;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  timezone?: string | null;
  websiteBookingEnabled?: boolean;
  createdAt?: string;
}

export interface UserBusinessDetails {
  businessId?: number;
  userId: string;
  email: string;
  name?: string;
  businessName?: string;
  businessPhone?: string;
  businessGst?: string | null;
  businessInfo?: string;
  address?: string;
  businessLogo?: string | null;
  industryType?: StoreIndustryType | string;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  timezone?: string | null;
  websiteBookingEnabled?: boolean;
}

