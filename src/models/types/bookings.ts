export type BookingStatus = "Pending" | "Confirmed" | "Completed" | "Cancelled";
export type PaymentStatus = "Paid" | "Unpaid" | "Pending" | "Refunded";

export interface Booking {
  id: string;
  rawId?: number;
  bookingId?: string;
  customerName: string;
  phone?: string;
  service: string;
  serviceDuration?: string;
  servicePrice?: number;
  category?: string;
  therapist: string;
  time: string;
  date?: string;
  paymentStatus?: PaymentStatus;
  paymentMethod?: string;
  status: BookingStatus;
  channel?: string;
  bookingDetails?: string;
}

export interface BookingStats {
  total: number;
  confirmed: number;
  pending: number;
  completed: number;
  cancelled: number;
}
