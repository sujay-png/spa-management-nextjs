export * from "./bookings";
export * from "./dashboard";
export * from "./customers";
export * from "./services";
export * from "./staff";
export * from "./auth";
export * from "./payments";

export interface TopService {
  id: string;
  name: string;
  price: number;
  bookingsCount: number;
  revenue: number;
  percentage?: number;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  totalBookings: number;
  totalSpent: number;
  lastVisit: string;
  status: "Active" | "Inactive";
}


