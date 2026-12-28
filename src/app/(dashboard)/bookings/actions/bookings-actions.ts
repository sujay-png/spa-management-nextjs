import { supabase } from "@/lib/supabase-browser";
import { Booking, BookingStatus, PaymentStatus, BookingStats } from "@/models/types";
import { authService } from "@/app/(auth)/login/actions/auth-actions";

export interface CreateBookingDTO {
  bookingId?: string;
  customerName: string;
  phone?: string;
  serviceId?: string;
  service: string;
  therapist?: string;
  paymentStatus?: PaymentStatus;
  date?: string;
  time?: string;
  status?: BookingStatus;
  totalAmount?: number;
  bookingDetails?: string;
}

export interface UpdateBookingDTO {
  customerName?: string;
  phone?: string;
  serviceId?: string;
  service?: string;
  therapist?: string;
  paymentStatus?: PaymentStatus;
  date?: string;
  time?: string;
  status?: BookingStatus;
  totalAmount?: number;
}

/**
 * Parses user-facing date and time slot strings into valid ISO timestamps
 * required by PostgreSQL timestamptz columns (start_time, end_time).
 */
export function parseDateTimeRange(dateStr?: string, timeStr?: string): { startTime: string; endTime: string } {
  const now = new Date();
  let year = now.getFullYear();
  let month = now.getMonth();
  let day = now.getDate();

  if (dateStr && dateStr.trim()) {
    const cleanDate = dateStr.trim();
    const isoMatch = cleanDate.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
    if (isoMatch) {
      year = parseInt(isoMatch[1], 10);
      month = parseInt(isoMatch[2], 10) - 1;
      day = parseInt(isoMatch[3], 10);
    } else {
      const dmyMatch = cleanDate.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
      if (dmyMatch) {
        day = parseInt(dmyMatch[1], 10);
        month = parseInt(dmyMatch[2], 10) - 1;
        year = parseInt(dmyMatch[3], 10);
      }
    }
  }

  let startHour = 10;
  let startMin = 0;
  let endHour = 11;
  let endMin = 0;

  if (timeStr && timeStr.trim()) {
    const parts = timeStr.split("-").map((s) => s.trim());

    const parseTimeComponent = (str: string) => {
      const match = str.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
      if (match) {
        let h = parseInt(match[1], 10);
        const m = parseInt(match[2], 10);
        const ampm = match[3]?.toUpperCase();
        if (ampm === "PM" && h < 12) h += 12;
        if (ampm === "AM" && h === 12) h = 0;
        return { h, m };
      }
      return null;
    };

    if (parts[0]) {
      const parsedStart = parseTimeComponent(parts[0]);
      if (parsedStart) {
        startHour = parsedStart.h;
        startMin = parsedStart.m;
      }
    }

    if (parts[1]) {
      const parsedEnd = parseTimeComponent(parts[1]);
      if (parsedEnd) {
        endHour = parsedEnd.h;
        endMin = parsedEnd.m;
      } else {
        endHour = (startHour + 1) % 24;
        endMin = startMin;
      }
    } else {
      endHour = (startHour + 1) % 24;
      endMin = startMin;
    }
  }

  const startDate = new Date(year, month, day, startHour, startMin, 0);
  const endDate = new Date(year, month, day, endHour, endMin, 0);

  return {
    startTime: !isNaN(startDate.getTime()) ? startDate.toISOString() : new Date().toISOString(),
    endTime: !isNaN(endDate.getTime()) ? endDate.toISOString() : new Date(Date.now() + 3600000).toISOString(),
  };
}

/**
 * Formats PostgreSQL timestamptz strings into user-friendly time slots (e.g. "10:00 AM - 11:00 AM").
 */
export function formatBookingTime(startTime?: string, endTime?: string): string {
  if (!startTime) return "10:00 AM - 11:00 AM";
  try {
    const sDate = new Date(startTime);
    if (isNaN(sDate.getTime())) return startTime;
    const sStr = sDate.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
    if (endTime) {
      const eDate = new Date(endTime);
      if (!isNaN(eDate.getTime())) {
        const eStr = eDate.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
        return `${sStr} - ${eStr}`;
      }
    }
    return sStr;
  } catch {
    return startTime;
  }
}

function formatBookingChannel(source?: string | null): string {
  const raw = String(source || "").trim();
  const s = raw.toLowerCase();
  if (s === "webapp" || s === "web_app" || s === "web app") {
    return "Web App";
  }
  if (!s || s === "app" || s === "website" || s === "web" || s.includes("iraspa")) {
    return "Website";
  }
  return raw;
}

export const bookingsService = {
  /**
   * READ: Fetch all bookings from Supabase with invoice link resolution
   */
  async getAll(): Promise<Booking[]> {
    const profile = await authService.getProfile();
    const businessId = profile?.businessId;

    if (!businessId) {
      return [];
    }

    const [bookingsRes, invoicesRes, customersRes, servicesRes] = await Promise.all([
      supabase
        .from("Booking")
        .select("*, joined_customer:Customers(id, customer_name, customer_phone), joined_service:services(id, service_name, designation, price)")
        .eq("business_ref", businessId)
        .order("created_at", { ascending: false }),
      supabase
        .from("spa_invoices")
        .select("id, booking_id, invoice_number, customer_name, customer_phone, service_date, payment_status, payment_method, total, created_at")
        .eq("business_ref", businessId)
        .order("created_at", { ascending: true }),
      supabase
        .from("Customers")
        .select("id, customer_name, customer_phone")
        .eq("business_ref", businessId),
      supabase
        .from("services")
        .select("id, service_name, designation, price")
        .eq("business_ref", businessId),
    ]);

    if (bookingsRes.error) {
      throw new Error(bookingsRes.error.message);
    }

    const customerMap = new Map<number, { name: string; phone: string }>();
    (customersRes.data || []).forEach((c: any) => {
      if (c.id) {
        customerMap.set(Number(c.id), {
          name: c.customer_name || "",
          phone: c.customer_phone || "",
        });
      }
    });

    const serviceMap = new Map<number, { name: string; designation: string; price: number }>();
    (servicesRes.data || []).forEach((s: any) => {
      if (s.id) {
        serviceMap.set(Number(s.id), {
          name: s.service_name || s.name || "",
          designation: s.designation || "General",
          price: Number(s.price || 0),
        });
      }
    });

    const extractText = (val: unknown): string | null => {
      if (!val) return null;
      if (typeof val === "string") {
        const trimmed = val.trim();
        if (!trimmed) return null;
        if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
          try {
            return extractText(JSON.parse(trimmed));
          } catch {
            return trimmed;
          }
        }
        return trimmed;
      }
      if (Array.isArray(val)) {
        const parts = val.map((v) => extractText(v)).filter(Boolean);
        return parts.length > 0 ? parts.join(", ") : null;
      }
      if (typeof val === "object") {
        const obj = val as any;
        return obj.service_name || obj.name || obj.title || null;
      }
      return null;
    };

    const normPhone = (val: unknown): string => {
      if (typeof val !== "string" && typeof val !== "number") return "";
      const digits = String(val).replace(/\D/g, "");
      return digits.length > 10 ? digits.slice(-10) : digits;
    };
    const normName = (val: unknown): string =>
      typeof val === "string" ? val.trim().toLowerCase() : "";

    const pickBetterInvoice = (existingInv: any, candidateInv: any) => {
      if (!existingInv) return candidateInv;
      const existingPaid = (existingInv.payment_status || "").toLowerCase() === "paid";
      const candidatePaid = (candidateInv.payment_status || "").toLowerCase() === "paid";
      if (candidatePaid && !existingPaid) return candidateInv;
      if (existingPaid && !candidatePaid) return existingInv;
      return candidateInv;
    };

    const invoices = invoicesRes.data || [];
    const invoiceByBookingId = new Map<number, any>();
    const invoiceByPhoneDate = new Map<string, any>();
    const invoiceByNameDate = new Map<string, any>();

    invoices.forEach((inv: any) => {
      const status = (inv.payment_status || "").toLowerCase();
      if (status === "void") return;

      if (inv.booking_id) {
        const key = Number(inv.booking_id);
        invoiceByBookingId.set(key, pickBetterInvoice(invoiceByBookingId.get(key), inv));
      }

      const invDate = inv.service_date
        ? new Date(inv.service_date).toISOString().split("T")[0]
        : inv.created_at
        ? new Date(inv.created_at).toISOString().split("T")[0]
        : "";
      const pKey = normPhone(inv.customer_phone);
      const nKey = normName(inv.customer_name);

      if (pKey && invDate) {
        const key = `${pKey}|${invDate}`;
        invoiceByPhoneDate.set(key, pickBetterInvoice(invoiceByPhoneDate.get(key), inv));
      }
      if (nKey && invDate) {
        const key = `${nKey}|${invDate}`;
        invoiceByNameDate.set(key, pickBetterInvoice(invoiceByNameDate.get(key), inv));
      }
    });

    return (bookingsRes.data || []).map((item: any) => {
      const cust = item.joined_customer || item.Customers;
      const svc = item.joined_service;
      const custIdNum = Number(item.customer_id);
      const svcIdNum = Number(item.service_id || item.service_ref);
      const mappedCust = custIdNum ? customerMap.get(custIdNum) : undefined;
      const mappedSvc = svcIdNum ? serviceMap.get(svcIdNum) : undefined;
      const rawId = Number(item.id);

      // Format date
      let dateStr = "";
      if (item.available_slot) {
        dateStr = new Date(item.available_slot).toISOString().split("T")[0];
      } else if (item.start_time) {
        dateStr = new Date(item.start_time).toISOString().split("T")[0];
      } else if (item.created_at) {
        dateStr = new Date(item.created_at).toISOString().split("T")[0];
      }

      const resolvedCustomerName =
        cust?.customer_name ||
        mappedCust?.name ||
        (typeof item.customer_ref === "string" && !item.customer_ref.match(/^\d+$/) ? item.customer_ref : null) ||
        item.customer_name ||
        (item.customer_id ? `Customer #${item.customer_id}` : "Walk-in Customer");

      const resolvedPhone =
        cust?.customer_phone ||
        mappedCust?.phone ||
        item.cust_phno ||
        item.phone ||
        item.customer_phone ||
        "-";

      const pKey = normPhone(resolvedPhone);
      const nKey = normName(resolvedCustomerName);
      const linkedInvoice =
        invoiceByBookingId.get(rawId) ||
        (pKey && dateStr ? invoiceByPhoneDate.get(`${pKey}|${dateStr}`) : undefined) ||
        (nKey && dateStr ? invoiceByNameDate.get(`${nKey}|${dateStr}`) : undefined);

      // Determine payment status from spa_invoices (fallback to Booking.payment_status)
      let paymentStatus: PaymentStatus = "Pending";
      let paymentMethod: string | undefined = undefined;

      if (linkedInvoice) {
        const invStatus = (linkedInvoice.payment_status || "").toLowerCase();
        if (invStatus === "paid") {
          paymentStatus = "Paid";
        } else if (invStatus === "unpaid") {
          paymentStatus = "Unpaid";
        }
        paymentMethod = linkedInvoice.payment_method;
      } else {
        const rawStatus = (item.payment_status || "").toLowerCase();
        if (rawStatus === "paid") paymentStatus = "Paid";
        else if (rawStatus === "unpaid") paymentStatus = "Unpaid";
        else paymentStatus = "Pending";
        paymentMethod = item.payment_method;
      }

      // Format time
      const timeStr = item.confirmed_time || formatBookingTime(item.start_time, item.end_time);

      // Duration & Price
      const durationVal = item.duration || svc?.duration || 60;
      const serviceDuration = `${durationVal} min`;
      const servicePrice = Number(item.total_amount || item.rate || svc?.price || mappedSvc?.price || 2200);

      // Normalized Booking ID
      const rawBookingId = item.booking_id
        ? String(item.booking_id).replace(/^#/, "BK")
        : `BK${String(rawId).padStart(4, "0")}`;
      const bookingId = rawBookingId;

      const resolvedServiceName =
        svc?.service_name ||
        svc?.name ||
        mappedSvc?.name ||
        extractText(item.service_name) ||
        extractText(item.services) ||
        extractText(item.requirements_booking) ||
        "Spa Treatment";

      return {
        id: String(item.id),
        rawId,
        bookingId,
        customerName: resolvedCustomerName,
        phone: resolvedPhone,
        service: resolvedServiceName,
        serviceDuration,
        servicePrice,
        category: svc?.designation || mappedSvc?.designation || "General",
        therapist: item.therapist || "Unassigned",
        paymentStatus,
        paymentMethod,
        date: dateStr,
        time: timeStr,
        status: (item.booking_status || item.status || "Pending") as BookingStatus,
        channel: formatBookingChannel(item.booking_source),
        bookingDetails: item.requirements_booking,
      };
    });
  },

  /**
   * Computes statistics across all loaded bookings.
   */
  computeStats(bookings: Booking[]): BookingStats {
    let confirmed = 0;
    let pending = 0;
    let completed = 0;
    let cancelled = 0;

    for (const b of bookings) {
      const st = (b.status || "").toLowerCase();
      if (st === "confirmed") confirmed++;
      else if (st === "completed" || st === "complete") completed++;
      else if (st === "cancelled") cancelled++;
      else pending++;
    }

    return {
      total: bookings.length,
      confirmed,
      pending,
      completed,
      cancelled,
    };
  },

  /**
   * CREATE: Insert a new booking into Supabase
   */
  async create(dto: CreateBookingDTO): Promise<Booking> {
    const profile = await authService.getProfile();
    const businessId = profile?.businessId;

    let customerId: any = null;
    if (dto.customerName) {
      let custQuery = supabase
        .from("Customers")
        .select("id")
        .eq("customer_name", dto.customerName.trim());
      if (businessId) {
        custQuery = custQuery.eq("business_ref", businessId);
      }
      const { data: existingCust } = await custQuery.maybeSingle();

      if (existingCust) {
        customerId = existingCust.id;
      } else {
        const custPayload: any = {
          customer_name: dto.customerName.trim(),
          customer_phone: dto.phone?.trim() || null,
        };
        if (businessId) custPayload.business_ref = businessId;
        const { data: newCust } = await supabase
          .from("Customers")
          .insert([custPayload])
          .select("id")
          .single();
        if (newCust) customerId = newCust.id;
      }
    }

    let serviceId: any = dto.serviceId ? Number(dto.serviceId) || dto.serviceId : null;
    let svcPrice = dto.totalAmount || 2200;

    if (serviceId) {
      let checkQuery = supabase
        .from("services")
        .select("id, price")
        .eq("id", serviceId);
      if (businessId) {
        checkQuery = checkQuery.eq("business_ref", businessId);
      }
      const { data: checkSvc } = await checkQuery.maybeSingle();
      if (!checkSvc) {
        serviceId = null;
      } else if (!dto.totalAmount) {
        svcPrice = Number(checkSvc.price || 2200);
      }
    }

    const { startTime, endTime } = parseDateTimeRange(dto.date, dto.time);

    const payload: any = {
      customer_id: customerId,
      customer_ref: dto.customerName.trim(),
      service_id: serviceId,
      services: dto.service.trim(),
      therapist: dto.therapist?.trim() || null,
      start_time: startTime,
      end_time: endTime,
      available_slot: startTime,
      confirmed_time: dto.time || "10:00 AM - 11:00 AM",
      payment_status: dto.paymentStatus || "Unpaid",
      booking_status: dto.status || "Pending",
      total_amount: dto.totalAmount ?? svcPrice,
      cust_phno: dto.phone?.trim() || null,
      requirements_booking: dto.bookingDetails || null,
      booking_source: "Web App",
    };

    if (businessId) {
      payload.business_ref = businessId;
    }

    const { data, error } = await supabase
      .from("Booking")
      .insert([payload])
      .select("*, joined_customer:Customers(customer_name, customer_phone), joined_service:services(service_name, designation, price)")
      .single();

    if (error) {
      throw new Error(error.message);
    }

    const cust = (data as any)?.joined_customer;
    const svc = (data as any)?.joined_service;
    const rawId = Number(data.id);

    return {
      id: String(data.id),
      rawId,
      bookingId: data.booking_id
        ? String(data.booking_id).replace(/^#/, "BK")
        : `BK${String(rawId).padStart(4, "0")}`,
      customerName: cust?.customer_name || dto.customerName,
      phone: cust?.customer_phone || dto.phone || "-",
      service: svc?.service_name || dto.service,
      serviceDuration: "60 min",
      servicePrice: svcPrice,
      category: svc?.designation || "General",
      therapist: data.therapist || dto.therapist || "Unassigned",
      paymentStatus: (data.payment_status || "Pending") as PaymentStatus,
      date: data.available_slot
        ? new Date(data.available_slot).toISOString().split("T")[0]
        : "",
      time: data.confirmed_time || formatBookingTime(data.start_time, data.end_time),
      status: (data.booking_status || "Pending") as BookingStatus,
      channel: formatBookingChannel(data.booking_source),
    };
  },

  /**
   * UPDATE: Change status (Pending -> Confirmed -> Completed -> Cancelled)
   */
  async updateStatus(id: string, status: BookingStatus): Promise<void> {
    const { error } = await supabase
      .from("Booking")
      .update({ booking_status: status })
      .eq("id", id);

    if (error) {
      throw new Error(error.message);
    }
  },

  /**
   * UPDATE: Full or partial update of a booking record
   */
  async update(id: string, dto: UpdateBookingDTO): Promise<Booking> {
    const { data: existing } = await supabase
      .from("Booking")
      .select("customer_id, service_id, joined_service:services(service_name)")
      .eq("id", id)
      .maybeSingle();

    const payload: Record<string, any> = {};
    if (dto.therapist !== undefined) {
      payload.therapist = dto.therapist.trim() || null;
    }
    if (dto.paymentStatus !== undefined) payload.payment_status = dto.paymentStatus;
    if (dto.status !== undefined) payload.booking_status = dto.status;
    if (dto.totalAmount !== undefined) payload.total_amount = dto.totalAmount;
    if (dto.phone !== undefined) payload.cust_phno = dto.phone.trim();

    if (dto.customerName !== undefined || dto.phone !== undefined) {
      if (existing?.customer_id) {
        const customerPatch: Record<string, any> = {};
        if (dto.customerName !== undefined) {
          customerPatch.customer_name = dto.customerName.trim();
        }
        if (dto.phone !== undefined) {
          customerPatch.customer_phone = dto.phone.trim();
        }
        if (Object.keys(customerPatch).length > 0) {
          await supabase
            .from("Customers")
            .update(customerPatch)
            .eq("id", existing.customer_id);
        }
      } else if (dto.customerName !== undefined) {
        payload.customer_ref = dto.customerName.trim();
      }
    }

    if (dto.service !== undefined) {
      const nextService = dto.service.trim();
      payload.services = nextService;
      const joinedSvcName = (existing as any)?.joined_service?.service_name;
      if (existing?.service_id && joinedSvcName !== nextService) {
        payload.service_id = null;
      }
    }

    if (dto.time !== undefined || dto.date !== undefined) {
      const { startTime, endTime } = parseDateTimeRange(dto.date, dto.time);
      payload.start_time = startTime;
      payload.end_time = endTime;
      payload.available_slot = startTime;
      if (dto.time) payload.confirmed_time = dto.time;
    }

    const { data, error } = await supabase
      .from("Booking")
      .update(payload)
      .eq("id", id)
      .select("*, joined_customer:Customers(customer_name, customer_phone), joined_service:services(service_name, price)")
      .single();

    if (error) {
      throw new Error(error.message);
    }

    const cust = (data as any)?.joined_customer;
    const svc = (data as any)?.joined_service;
    const rawId = Number(data.id);

    return {
      id: String(data.id),
      rawId,
      bookingId: data.booking_id
        ? String(data.booking_id).replace(/^#/, "BK")
        : `BK${String(rawId).padStart(4, "0")}`,
      customerName: cust?.customer_name || dto.customerName || "Customer",
      phone: cust?.customer_phone || dto.phone || "-",
      service: svc?.service_name || (typeof data.services === "string" ? data.services : null) || dto.service || "Spa Treatment",
      serviceDuration: "60 min",
      servicePrice: Number(data.total_amount || svc?.price || 2200),
      therapist: data.therapist || dto.therapist || "Unassigned",
      paymentStatus: (data.payment_status || "Pending") as PaymentStatus,
      date: data.available_slot
        ? new Date(data.available_slot).toISOString().split("T")[0]
        : "",
      time: data.confirmed_time || formatBookingTime(data.start_time, data.end_time),
      status: (data.booking_status || "Pending") as BookingStatus,
      channel: formatBookingChannel(data.booking_source),
    };
  },

  /**
   * DELETE: Remove booking
   */
  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from("Booking")
      .delete()
      .eq("id", id);

    if (error) {
      throw new Error(error.message);
    }
  },

  /**
   * READ: Fetch active therapist/staff names for dropdown selection
   */
  async getTherapists(): Promise<string[]> {
    const profile = await authService.getProfile();
    const businessId = profile?.businessId;

    const names: string[] = [];

    // 1. Fetch from Therapist table (powers /staff page)
    try {
      let query = supabase.from("Therapist").select("name");
      if (businessId) {
        query = query.eq("business_ref", businessId);
      }
      const { data } = await query;
      if (data && data.length > 0) {
        data.forEach((item: any) => {
          if (item?.name && typeof item.name === "string") {
            const clean = item.name.trim();
            if (clean && !names.includes(clean)) names.push(clean);
          }
        });
      }
    } catch {}

    // 2. Fallback check for staff table if present
    try {
      let query = supabase.from("staff").select("name");
      if (businessId) {
        query = query.eq("business_ref", businessId);
      }
      const { data } = await query;
      if (data && data.length > 0) {
        data.forEach((item: any) => {
          if (item?.name && typeof item.name === "string") {
            const clean = item.name.trim();
            if (clean && !names.includes(clean)) names.push(clean);
          }
        });
      }
    } catch {}

    return names;
  },
};
