import { supabase } from "@/lib/supabase-browser";
import { authService } from "@/app/(auth)/login/actions/auth-actions";
import {
  BillingSettings,
  Invoice,
  InvoiceItem,
  PaymentStats,
  InvoicePaymentStatus,
  PaymentMethod,
} from "@/models/types";

export interface CreateInvoiceDTO {
  existingId?: string;
  invoicePrefix?: string;
  startingInvoiceNumber?: number;
  customerName: string;
  customerPhone?: string;
  therapist?: string;
  items: InvoiceItem[];
  discount?: number;
  gstRate?: number;
  paymentStatus: InvoicePaymentStatus;
  paymentMethod?: PaymentMethod;
  notes?: string;
  bookingId?: number;
}

export const paymentsService = {
  /**
   * Fetches billing settings (UPI ID, GSTIN) for this business.
   */
  async getBillingSettings(): Promise<BillingSettings> {
    const profile = await authService.getProfile();
    const businessId = profile?.businessId;

    const defaultPrefix = (profile?.businessName || "INV")
      .replace(/[^A-Za-z]/g, "")
      .slice(0, 3)
      .toUpperCase() || "INV";

    const defaultSettings: BillingSettings = {
      businessRef: businessId ? Number(businessId) : undefined,
      businessName: profile?.businessName || "Spa Management",
      upiId: "",
      upiPayeeName: profile?.businessName || "Spa Management",
      invoicePrefix: defaultPrefix,
      startingInvoiceNumber: 945,
      sacCode: "999722",
      footerNote: "Thank you for visiting. We look forward to seeing you again!",
      email: profile?.email || "",
      gstin: profile?.businessGst || "29ACFFA5353F1ZF",
      address: profile?.address || "",
      phone: profile?.businessPhone || "",
      defaultGstRate: 18,
      gstInclusive: false,
    };

    if (!businessId) return defaultSettings;

    try {
      const { data, error } = await supabase
        .from("spa_billing_settings")
        .select("*")
        .eq("business_ref", businessId)
        .maybeSingle();

      if (error || !data) {
        return defaultSettings;
      }

      return {
        businessRef: Number(data.business_ref),
        businessName: data.business_name || defaultSettings.businessName,
        upiId: data.upi_id || "",
        upiPayeeName: data.upi_payee_name || data.business_name || defaultSettings.upiPayeeName,
        invoicePrefix: data.invoice_prefix || defaultSettings.invoicePrefix,
        startingInvoiceNumber: Number(data.starting_invoice_number) || 945,
        sacCode: data.sac_code || defaultSettings.sacCode,
        footerNote: data.footer_note || defaultSettings.footerNote,
        email: data.email || defaultSettings.email,
        gstin: data.gstin || defaultSettings.gstin,
        address: data.address || defaultSettings.address,
        phone: data.phone || defaultSettings.phone,
        bankAccountHolder: data.bank_account_holder || "",
        bankName: data.bank_name || "",
        bankAccountNo: data.bank_account_no || "",
        bankBranchIfsc: data.bank_branch_ifsc || "",
        defaultGstRate: Number(data.default_gst_rate) || 18,
        gstInclusive: data.gst_inclusive ?? false,
      };
    } catch {
      return defaultSettings;
    }
  },

  /**
   * Saves or updates billing settings in Supabase.
   */
async saveBillingSettings(settings: BillingSettings): Promise<BillingSettings> {
    const profile = await authService.getProfile();
    const businessId = profile?.businessId ?? settings.businessRef;

    if (!businessId) {
      throw new Error("Missing business_ref: unable to save billing settings.");
    }

    const payload = {
      business_ref: Number(businessId),
      business_name: settings.businessName,
      upi_id: settings.upiId || null,
      upi_payee_name: settings.upiPayeeName || null,
      invoice_prefix: settings.invoicePrefix || "INV",
      starting_invoice_number: Number(settings.startingInvoiceNumber) || 945,
      sac_code: settings.sacCode || "999722",
      footer_note: settings.footerNote || null,
      email: settings.email || null,
      gstin: settings.gstin || null,
      address: settings.address || null,
      phone: settings.phone || null,
      bank_account_holder: settings.bankAccountHolder || null,
      bank_name: settings.bankName || null,
      bank_account_no: settings.bankAccountNo || null,
      bank_branch_ifsc: settings.bankBranchIfsc || null,
      default_gst_rate: Number(settings.defaultGstRate ?? 18),
      gst_inclusive: Boolean(settings.gstInclusive),
    };

    const { data, error } = await supabase
      .from("spa_billing_settings")
      .upsert(payload, { onConflict: "business_ref" })
      .select()
      .single();

    if (error) {
      console.error("Supabase saveBillingSettings error:", error);
      throw new Error(error.message);
    }

    return {
      businessRef: Number(data.business_ref),
      businessName: data.business_name,
      upiId: data.upi_id || "",
      upiPayeeName: data.upi_payee_name || data.business_name,
      invoicePrefix: data.invoice_prefix || "INV",
      startingInvoiceNumber: Number(data.starting_invoice_number) || 945,
      sacCode: data.sac_code || "999722",
      footerNote: data.footer_note || "",
      email: data.email || "",
      gstin: data.gstin || "",
      address: data.address || "",
      phone: data.phone || "",
      bankAccountHolder: data.bank_account_holder || "",
      bankName: data.bank_name || "",
      bankAccountNo: data.bank_account_no || "",
      bankBranchIfsc: data.bank_branch_ifsc || "",
      defaultGstRate: Number(data.default_gst_rate) || 18,
      gstInclusive: data.gst_inclusive ?? false,
    };
  },

  /**
   * Fetches all invoices from `spa_invoices` plus any unlinked rows from `Booking`.
   */
  async getInvoices(): Promise<Invoice[]> {
    const profile = await authService.getProfile();
    const businessId = profile?.businessId;

    if (!businessId) return [];

    const [invoicesRes, bookingsRes] = await Promise.all([
      supabase
        .from("spa_invoices")
        .select("*")
        .eq("business_ref", businessId)
        .order("created_at", { ascending: false }),
      supabase
        .from("Booking")
        .select("*")
        .eq("business_ref", businessId)
        .order("created_at", { ascending: false }),
    ]);

    if (invoicesRes.error) {
      console.error("spa_invoices getInvoices error:", invoicesRes.error);
    }
    if (bookingsRes.error) {
      console.error("Booking getInvoices error:", bookingsRes.error);
    }

    const mappedInvoices: Invoice[] = (!invoicesRes.error && invoicesRes.data
      ? invoicesRes.data
      : []
    ).map((row: any) => ({
      id: String(row.id),
      businessRef: Number(row.business_ref),
      bookingId: row.booking_id ? Number(row.booking_id) : undefined,
      invoiceNumber: row.invoice_number || `INV-${String(row.id).padStart(4, "0")}`,
      customerName: row.customer_name || "Guest Customer",
      customerPhone: row.customer_phone || "-",
      therapist: row.therapist || "-",
      serviceDate: row.service_date || row.created_at?.split("T")[0],
      items: Array.isArray(row.items) ? row.items : [],
      subtotal: Number(row.subtotal) || 0,
      discount: Number(row.discount) || 0,
      taxableAmount: Number(row.taxable_amount) || 0,
      gstRate: Number(row.gst_rate) || 0,
      cgst: Number(row.cgst) || 0,
      sgst: Number(row.sgst) || 0,
      roundOff: Number(row.round_off) || 0,
      total: Number(row.total) || 0,
      paymentStatus: (row.payment_status || "unpaid").toLowerCase() as InvoicePaymentStatus,
      paymentMethod: row.payment_method as PaymentMethod | undefined,
      paymentRef: row.payment_ref,
      paidAt: row.paid_at,
      notes: row.notes,
      createdAt: row.created_at || new Date().toISOString(),
    }));

    const linkedBookingIds = new Set<number>(
      mappedInvoices
        .map((inv) => inv.bookingId)
        .filter((id): id is number => typeof id === "number" && !isNaN(id))
    );

    const unlinkedBookings: Invoice[] = (!bookingsRes.error && bookingsRes.data
      ? bookingsRes.data
      : []
    )
      .filter((b: any) => !linkedBookingIds.has(Number(b.id)))
      .map((b: any, index: number) => {
        const totalAmount = Number(b.total_amount || b.rate || 2200);
        const isPaid = (b.payment_status || "").toLowerCase() === "paid";
        const serviceName = b.services || b.service_name || "Spa Treatment";

        const createdDate = new Date(b.created_at || Date.now());
        const yr = createdDate.getFullYear();
        const fy = createdDate.getMonth() >= 3
          ? `${String(yr).slice(-2)}/${String(yr + 1).slice(-2)}`
          : `${String(yr - 1).slice(-2)}/${String(yr).slice(-2)}`;

        return {
          id: `bk-inv-${b.id}`,
          businessRef: Number(businessId),
          bookingId: Number(b.id),
          invoiceNumber: `INV-${fy}-${945 + index}`,
          customerName: b.customer_ref || b.customer_name || "Customer",
          customerPhone: b.cust_phno || b.phone || "-",
          therapist: b.therapist || "-",
          serviceDate: b.available_slot
            ? new Date(b.available_slot).toISOString().split("T")[0]
            : b.created_at
            ? new Date(b.created_at).toISOString().split("T")[0]
            : new Date().toISOString().split("T")[0],
          items: [
            {
              description: serviceName,
              qty: 1,
              rate: totalAmount,
              amount: totalAmount,
            },
          ],
          subtotal: totalAmount,
          discount: 0,
          taxableAmount: totalAmount,
          gstRate: 0,
          cgst: 0,
          sgst: 0,
          roundOff: 0,
          total: totalAmount,
          paymentStatus: isPaid ? "paid" : "unpaid",
          paymentMethod: isPaid ? "UPI" : undefined,
          createdAt: b.created_at || new Date().toISOString(),
        };
      });

    return [...mappedInvoices, ...unlinkedBookings].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  /**
   * Computes revenue and tax stats from the current invoices list.
   */
  computeStats(invoices: Invoice[]): PaymentStats {
    const now = new Date();
    const todayStr = now.toISOString().split("T")[0];
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    let todayCollection = 0;
    let todayPaidCount = 0;
    let monthCollection = 0;
    let monthGst = 0;
    let unpaidTotal = 0;
    let unpaidCount = 0;
    let paidInvoicesCount = 0;
    let totalPaidRevenue = 0;

    for (const inv of invoices) {
      if (inv.paymentStatus === "void") continue;

      const invDate = new Date(inv.paidAt || inv.createdAt);
      const isThisMonth =
        invDate.getFullYear() === currentYear && invDate.getMonth() === currentMonth;
      const isToday = (inv.createdAt || "").startsWith(todayStr);

      if (inv.paymentStatus === "paid") {
        totalPaidRevenue += inv.total;
        paidInvoicesCount += 1;

        if (isToday) {
          todayCollection += inv.total;
          todayPaidCount += 1;
        }

        if (isThisMonth) {
          monthCollection += inv.total;
          monthGst += inv.cgst + inv.sgst;
        }
      } else if (inv.paymentStatus === "unpaid") {
        unpaidTotal += inv.total;
        unpaidCount += 1;
      }
    }

    const averageTicket =
      paidInvoicesCount > 0 ? Math.round(totalPaidRevenue / paidInvoicesCount) : 0;

    return {
      todayCollection,
      todayPaidCount,
      monthCollection,
      monthGst,
      unpaidTotal,
      unpaidCount,
      averageTicket,
    };
  },

  /**
   * Helper to generate next invoice number.
   * Enforces a floor of startSeq (default 945) and increments sequentially.
   */
  async getNextInvoiceNumber(
    businessRef?: number,
    prefix: string = "INV",
    startSeq: number = 945
  ): Promise<string> {
    // 1. Calculate Indian financial year (e.g. 26/27)
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const fy = month >= 3
      ? `${String(year).slice(-2)}/${String(year + 1).slice(-2)}`
      : `${String(year - 1).slice(-2)}/${String(year).slice(-2)}`;

    // 2. Seed floor at startSeq - 1 (e.g. 944, so the next becomes 945)
    let maxSeq = startSeq - 1;

    if (businessRef) {
      try {
        const { data } = await supabase
          .from("spa_invoices")
          .select("invoice_number")
          .eq("business_ref", businessRef);

        if (data && data.length > 0) {
          for (const row of data) {
            const numStr = String(row.invoice_number || "");
            const match = numStr.match(/(\d+)$/);
            if (match) {
              const parsed = parseInt(match[1], 10);
              if (!isNaN(parsed) && parsed > maxSeq) {
                maxSeq = parsed;
              }
            }
          }
        }
      } catch {
        // Fallback
      }
    }

    const nextSeq = maxSeq + 1;
    return `${prefix}-${fy}-${nextSeq}`;
  },

  /**
   * Creates or updates a bill / invoice.
   */
  async createInvoice(dto: CreateInvoiceDTO): Promise<Invoice> {
    const profile = await authService.getProfile();
    const businessId = profile?.businessId;
    const bRef = businessId ? Number(businessId) : undefined;

    const subtotal = dto.items.reduce((s, item) => s + item.rate * item.qty, 0);
    const discount = dto.discount || 0;
    const taxable = Math.max(0, subtotal - discount);
    const gstRate = dto.gstRate || 0;
    const gstAmount = Math.round((taxable * (gstRate / 100)) * 100) / 100;
    const cgst = gstRate > 0 ? Math.round((gstAmount / 2) * 100) / 100 : 0;
    const sgst = gstRate > 0 ? Math.round((gstAmount / 2) * 100) / 100 : 0;
    const total = Math.round(taxable + gstAmount);
    const roundOff = Math.round((total - (taxable + gstAmount)) * 100) / 100;

    const now = new Date();
    const prefix =
      dto.invoicePrefix && dto.invoicePrefix !== "IRA"
        ? dto.invoicePrefix
        : "INV";
    const startSeq = dto.startingInvoiceNumber || 945;
    const invNumber = await this.getNextInvoiceNumber(bRef, prefix, startSeq);

    const existingInvoiceId =
      dto.existingId && !dto.existingId.startsWith("bk-inv-")
        ? dto.existingId
        : undefined;
    const invoiceId = existingInvoiceId || `inv-${Date.now()}`;

    const newInvoice: Invoice = {
      id: invoiceId,
      businessRef: bRef,
      bookingId: dto.bookingId,
      invoiceNumber: invNumber,
      customerName: dto.customerName.trim(),
      customerPhone: dto.customerPhone?.trim(),
      therapist: dto.therapist?.trim(),
      serviceDate: now.toISOString().split("T")[0],
      items: dto.items,
      subtotal,
      discount,
      taxableAmount: taxable,
      gstRate,
      cgst,
      sgst,
      roundOff,
      total,
      paymentStatus: dto.paymentStatus,
      paymentMethod: dto.paymentMethod,
      paidAt: dto.paymentStatus === "paid" ? now.toISOString() : undefined,
      notes: dto.notes,
      createdAt: now.toISOString(),
    };

    // 1. Try writing or updating spa_invoices table in Supabase
    try {
      const payload: Record<string, any> = {
        business_ref: businessId,
        booking_id: dto.bookingId || null,
        invoice_number: invNumber,
        customer_name: dto.customerName.trim(),
        customer_phone: dto.customerPhone?.trim() || null,
        therapist: dto.therapist?.trim() || null,
        service_date: now.toISOString().split("T")[0],
        items: dto.items,
        subtotal,
        discount,
        taxable_amount: taxable,
        gst_rate: gstRate,
        cgst,
        sgst,
        round_off: roundOff,
        total,
        payment_status: dto.paymentStatus,
        payment_method: dto.paymentMethod || null,
        paid_at: dto.paymentStatus === "paid" ? now.toISOString() : null,
        notes: dto.notes || null,
      };

      if (existingInvoiceId) {
        const { error: updateErr } = await supabase
          .from("spa_invoices")
          .update(payload)
          .eq("id", existingInvoiceId);
        if (updateErr) {
          console.error("spa_invoices update error:", updateErr);
        }
      } else {
        const { data, error: insertErr } = await supabase
          .from("spa_invoices")
          .insert([payload])
          .select("id")
          .maybeSingle();
        if (insertErr) {
          console.error("spa_invoices insert error:", insertErr);
        }
        if (data?.id) {
          newInvoice.id = String(data.id);
        }
      }
    } catch {
      // Table may not exist yet, fallback gracefully
    }

    // 2. If attached to a booking, update booking payment status
    if (dto.bookingId) {
      try {
        await supabase
          .from("Booking")
          .update({
            payment_status: dto.paymentStatus === "paid" ? "Paid" : "Unpaid",
            total_amount: total,
          })
          .eq("id", dto.bookingId);
      } catch {
        // Non-fatal
      }
    }

    return newInvoice;
  },

  /**
   * Marks an invoice as paid (settled) with method and optional UTR reference
   */
  async markPaid(
    invoiceId: string,
    details: { method: PaymentMethod; reference?: string; bookingId?: number }
  ): Promise<boolean> {
    const now = new Date().toISOString();
    try {
      const { error: markPaidErr } = await supabase
        .from("spa_invoices")
        .update({
          payment_status: "paid",
          payment_method: details.method,
          payment_ref: details.reference || null,
          paid_at: now,
          notes: null,
        })
        .eq("id", invoiceId);
      if (markPaidErr) {
        console.error("spa_invoices markPaid error:", markPaidErr);
      }
    } catch (err) {
      console.error("spa_invoices markPaid exception:", err);
    }

    if (details.bookingId) {
      try {
        await supabase
          .from("Booking")
          .update({
            payment_status: "Paid",
          })
          .eq("id", details.bookingId);
      } catch {
        // Non-fatal
      }
    }

    return true;
  },
};
