export interface InvoiceItem {
  description: string;
  sac?: string;
  qty: number;
  rate: number;
  amount: number;
}

export type PaymentMethod = "UPI" | "Cash" | "Card";
export type InvoicePaymentStatus = "paid" | "unpaid" | "void";

export interface Invoice {
  id: string;
  businessRef?: number;
  bookingId?: number;
  invoiceNumber: string;
  customerName: string;
  customerPhone?: string;
  therapist?: string;
  serviceDate?: string;
  items: InvoiceItem[];
  subtotal: number;
  discount: number;
  taxableAmount: number;
  gstRate: number;
  cgst: number;
  sgst: number;
  roundOff: number;
  total: number;
  paymentStatus: InvoicePaymentStatus;
  paymentMethod?: PaymentMethod;
  paymentRef?: string;
  paidAt?: string;
  notes?: string;
  createdAt: string;
}

export interface BillingSettings {
  businessRef?: number;
  businessName: string;
  upiId?: string;
  upiPayeeName?: string;
  invoicePrefix?: string;
  startingInvoiceNumber?: number;
  sacCode?: string;
  footerNote?: string;
  email?: string;
  gstin?: string;
  address?: string;
  phone?: string;
  bankAccountHolder?: string;
  bankName?: string;
  bankAccountNo?: string;
  bankBranchIfsc?: string;
  defaultGstRate: number;
  gstInclusive: boolean;
}

export interface PaymentStats {
  todayCollection: number;
  todayPaidCount: number;
  monthCollection: number;
  monthGst: number;
  unpaidTotal: number;
  unpaidCount: number;
  averageTicket: number;
}
