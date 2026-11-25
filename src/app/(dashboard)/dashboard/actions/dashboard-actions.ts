import { supabase } from "@/lib/supabase-browser";
import { Booking, TopService, BookingStatus, PaymentStatus, Invoice } from "@/models/types";
import { authService } from "@/app/(auth)/login/actions/auth-actions";
import { paymentsService } from "@/app/(dashboard)/payments/actions/payments-actions";

export interface DayCollection {
  date: string;
  dayName: string;
  amount: number;
  count: number;
  isToday: boolean;
}

export interface PaymentIssue {
  id: string;
  level: "error" | "warning" | "info";
  title: string;
  subtitle: string;
  actionLabel?: string;
  actionHref?: string;
}

export interface PaymentsOverviewData {
  setupMissing: boolean;
  unpaidInvoices: Invoice[];
  uncollectedBookings: Array<{
    id: string;
    bookingId: number;
    customerName: string;
    serviceName: string;
    amount: number;
    date: string;
  }>;
  unpaidTotal: number;
  last7Days: DayCollection[];
  last7DaysTotal: number;
  monthByMethod: {
    upi: number;
    cash: number;
    card: number;
    total: number;
  };
  issues: PaymentIssue[];
}

export interface DashboardOverviewData {
  userName: string;
  stats: {
    collectedToday: number;
    monthCollection: number;
    totalRevenue: number;
    todaysBookings: number;
    totalCustomers: number;
    avgWaitTime: string;
  };
  upcomingAppointments: Booking[];
  topServices: TopService[];
  paymentsOverview: PaymentsOverviewData;
}

export const dashboardService = {
  /**
   * Fetches and aggregates all metrics required by the dashboard.
   */
  async getDashboardData(): Promise<DashboardOverviewData> {
    // 1. Fetch current business ID & user profile
    const profile = await authService.getProfile();
    const businessId = profile?.businessId;
    const userName = profile?.businessName || profile?.email?.split("@")[0] || "Spa Management";

    if (!businessId) {
      return {
        userName,
        stats: {
          collectedToday: 0,
          monthCollection: 0,
          totalRevenue: 0,
          todaysBookings: 0,
          totalCustomers: 0,
          avgWaitTime: "5m",
        },
        upcomingAppointments: [],
        topServices: [],
        paymentsOverview: {
          setupMissing: true,
          unpaidInvoices: [],
          uncollectedBookings: [],
          unpaidTotal: 0,
          last7Days: [],
          last7DaysTotal: 0,
          monthByMethod: { upi: 0, cash: 0, card: 0, total: 0 },
          issues: [],
        },
      };
    }

    // 2. Query bookings, customers, services, and payments in parallel
    const [bookingsRes, customersRes, servicesRes, invoices, billingSettings] =
      await Promise.all([
        supabase
          .from("Booking")
          .select("*, joined_customer:Customers(id, customer_name, customer_phone), joined_service:services(id, service_name, designation, price)")
          .eq("business_ref", businessId)
          .order("created_at", { ascending: false }),
        supabase
          .from("Customers")
          .select("id, customer_name, customer_phone", { count: "exact" })
          .eq("business_ref", businessId),
        supabase
          .from("services")
          .select("*")
          .eq("business_ref", businessId)
          .order("created_at", { ascending: false }),
        paymentsService.getInvoices(),
        paymentsService.getBillingSettings(),
      ]);

    const rawBookings = bookingsRes.data || [];
    const rawCustomers = customersRes.data || [];
    const servicesList = servicesRes.data || [];
    const totalCustomers = customersRes.count ?? (customersRes.data?.length || 0);

    // Build customer & service lookup maps
    const customerMap = new Map<number, string>();
    const customerPhoneMap = new Map<number, string>();
    rawCustomers.forEach((c: any) => {
      const name = c.customer_name || "";
      const phone = c.customer_phone || "";
      if (c.id) {
        if (name) customerMap.set(Number(c.id), name);
        if (phone) customerPhoneMap.set(Number(c.id), phone);
      }
    });

    const serviceNameMap = new Map<number, string>();
    servicesList.forEach((s: any) => {
      const sName = s.service_name || s.name || "";
      if (s.id && sName) {
        serviceNameMap.set(Number(s.id), sName);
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

    const resolveServiceName = (item: any): string => {
      const joined = item.joined_service;
      const svcId = Number(item.service_id || item.service_ref);
      return (
        joined?.service_name ||
        joined?.name ||
        (svcId ? serviceNameMap.get(svcId) : null) ||
        extractText(item.service_name) ||
        extractText(item.services) ||
        extractText(item.requirements_booking) ||
        "Spa Treatment"
      );
    };

    const formatDashboardTime = (startTime?: string, endTime?: string): string => {
      if (!startTime) return "10:00 AM";
      if (!startTime.includes("T") && (startTime.includes("AM") || startTime.includes("PM"))) {
        return startTime;
      }
      try {
        const sDate = new Date(startTime);
        if (isNaN(sDate.getTime())) return startTime;
        const sStr = sDate.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
        if (endTime) {
          const eDate = new Date(endTime);
          if (!isNaN(eDate.getTime())) {
            const eStr = eDate.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
            return `${sStr} - ${eStr}`;
          }
        }
        return sStr;
      } catch {
        return startTime;
      }
    };

    // 3. Map bookings into typed Booking models
    const bookings: Booking[] = rawBookings.map((item: any) => {
      const custObj = item.joined_customer || item.Customers;
      const custIdNum = Number(item.customer_id);
      const resolvedCustomerName =
        custObj?.customer_name ||
        (custIdNum ? customerMap.get(custIdNum) : null) ||
        (typeof item.customer_ref === "string" && !item.customer_ref.match(/^\d+$/) ? item.customer_ref : null) ||
        item.customer_name ||
        (item.customer_id ? `Customer #${item.customer_id}` : "Walk-in Customer");

      const resolvedPhone =
        custObj?.customer_phone ||
        (custIdNum ? customerPhoneMap.get(custIdNum) : null) ||
        item.cust_phno ||
        item.phone ||
        "-";

      const timeFormatted = item.confirmed_time || formatDashboardTime(item.start_time, item.end_time);

      const resolvedServiceName = resolveServiceName(item);

      return {
        id: String(item.id),
        bookingId: item.booking_id || `Bk-${String(item.id).slice(0, 4)}`,
        customerName: resolvedCustomerName,
        phone: resolvedPhone,
        service: resolvedServiceName,
        therapist: item.therapist || "Therapist",
        paymentStatus: (item.payment_status || "Pending") as PaymentStatus,
        date: item.available_slot
          ? new Date(item.available_slot).toISOString().split("T")[0]
          : item.created_at
          ? new Date(item.created_at).toISOString().split("T")[0]
          : "",
        time: timeFormatted,
        status: (item.booking_status || item.status || "Pending") as BookingStatus,
      };
    });

    // 4. Compute revenue from bookings fallback
    const servicePriceMap = new Map<string, number>();
    servicesList.forEach((s) => {
      const sName = (s.service_name || s.name || "").toLowerCase().trim();
      const basePrice = Number(s.price ?? s.options?.[0]?.price ?? 0);
      servicePriceMap.set(sName, basePrice);
    });

    const getBookingPrice = (serviceInput: unknown): number => {
      let serviceText = "";
      if (typeof serviceInput === "string") {
        serviceText = serviceInput;
      } else if (typeof serviceInput === "object" && serviceInput !== null) {
        const sObj = serviceInput as any;
        serviceText = sObj.service_name || sObj.name || "";
        if (sObj.price) return Number(sObj.price);
      }
      if (!serviceText) return 2200;
      const lower = serviceText.toLowerCase();
      if (servicePriceMap.has(lower)) {
        return servicePriceMap.get(lower)!;
      }
      for (const [sName, price] of servicePriceMap.entries()) {
        if (lower.includes(sName)) return price;
      }
      return 2200;
    };

    let totalRevenueFallback = 0;
    bookings.forEach((b) => {
      totalRevenueFallback += getBookingPrice(b.service);
    });

    // 5. Today's Bookings count
    const now = new Date();
    const todayISO = now.toISOString().split("T")[0];
    const todaysBookingsCount = bookings.filter((b) => {
      const bDate = b.date?.trim();
      return bDate === todayISO;
    }).length;

    // 6. Avg Wait Time
    const pendingCount = bookings.filter((b) => b.status === "Pending").length;
    const avgWaitTime = pendingCount > 0 ? `${Math.min(pendingCount * 10, 45)}m` : "5m";

    // 7. Top Services calculation
    const topServices: TopService[] = servicesList.map((s) => {
      const sName = s.service_name || s.name || "Treatment";
      const basePrice = Number(s.price ?? s.options?.[0]?.price ?? 0);
      const sNameLower = sName.toLowerCase().trim();

      const matchingBookingsCount = bookings.filter((b) =>
        b.service.toLowerCase().includes(sNameLower)
      ).length;

      const serviceRevenue = matchingBookingsCount * (basePrice || 2200);
      const percentage =
        bookings.length > 0
          ? Math.round((matchingBookingsCount / bookings.length) * 100)
          : 0;

      return {
        id: String(s.id),
        name: sName,
        price: basePrice || 2200,
        bookingsCount: matchingBookingsCount,
        revenue: serviceRevenue,
        percentage,
      };
    });
    topServices.sort((a, b) => b.bookingsCount - a.bookingsCount || b.price - a.price);

    // 8. Payment Stats & Overview
    const paymentStats = paymentsService.computeStats(invoices);
    const collectedToday = paymentStats.todayCollection > 0
      ? paymentStats.todayCollection
      : totalRevenueFallback > 0 ? totalRevenueFallback : 0;
    const monthCollection = paymentStats.monthCollection;

    // Unpaid Invoices
    const unpaidInvoices = invoices.filter((i) => i.paymentStatus === "unpaid");

    // Uncollected Bookings (Completed or Paid in booking table without an invoice)
    const invoicedBookingIds = new Set(
      invoices.map((i) => i.bookingId).filter(Boolean)
    );
    const uncollectedBookings = rawBookings
      .filter((b: any) => {
        const isCompleted = (b.booking_status || b.status || "").toLowerCase().startsWith("complete");
        const bId = Number(b.id);
        return isCompleted && !invoicedBookingIds.has(bId);
      })
      .map((b: any) => {
        const resolvedSvc = resolveServiceName(b);
        return {
          id: String(b.id),
          bookingId: Number(b.id),
          customerName:
            b.joined_customer?.customer_name ||
            b.Customers?.customer_name ||
            customerMap.get(Number(b.customer_id)) ||
            (typeof b.customer_ref === "string" && !b.customer_ref.match(/^\d+$/) ? b.customer_ref : null) ||
            b.customer_name ||
            (b.customer_id ? `Customer #${b.customer_id}` : "Customer"),
          serviceName: resolvedSvc,
          amount: Number(b.total_amount || b.rate || getBookingPrice(b.joined_service || resolvedSvc)),
          date: b.available_slot
            ? new Date(b.available_slot).toISOString().split("T")[0]
            : todayISO,
        };
      });

    const uncollectedTotal = uncollectedBookings.reduce((sum, item) => sum + item.amount, 0);
    const unpaidTotal = paymentStats.unpaidTotal + uncollectedTotal;

    // 9. Collections — Last 7 Days
    const last7Days: DayCollection[] = [];
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().split("T")[0];
      const isToday = i === 0;
      const dayName = isToday ? "Today" : dayNames[d.getDay()];

      const dayInvoices = invoices.filter((inv) => {
        if (inv.paymentStatus !== "paid") return false;
        const invDate = (inv.paidAt || inv.createdAt).split("T")[0];
        return invDate === iso;
      });

      const dayAmount = dayInvoices.reduce((sum, inv) => sum + inv.total, 0);
      last7Days.push({
        date: iso,
        dayName,
        amount: dayAmount,
        count: dayInvoices.length,
        isToday,
      });
    }
    const last7DaysTotal = last7Days.reduce((sum, d) => sum + d.amount, 0);

    // 10. Month by Method Split
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    let upiTotal = 0;
    let cashTotal = 0;
    let cardTotal = 0;

    for (const inv of invoices) {
      if (inv.paymentStatus !== "paid") continue;
      const invDate = new Date(inv.paidAt || inv.createdAt);
      if (invDate.getFullYear() === currentYear && invDate.getMonth() === currentMonth) {
        const method = (inv.paymentMethod || "UPI").toUpperCase();
        if (method === "CASH") cashTotal += inv.total;
        else if (method === "CARD") cardTotal += inv.total;
        else upiTotal += inv.total;
      }
    }
    const methodTotal = upiTotal + cashTotal + cardTotal;

    // 11. Diagnostic Issues List matching Flutter
    const issues: PaymentIssue[] = [];
    if (!billingSettings.upiId) {
      issues.push({
        id: "missing-upi",
        level: "error",
        title: "UPI ID not set up",
        subtitle: "QR codes cannot be generated without merchant UPI ID",
        actionLabel: "Fix",
        actionHref: "/payments",
      });
    }

    const overdueUnpaid = unpaidInvoices.filter((inv) => {
      const diffHours = (now.getTime() - new Date(inv.createdAt).getTime()) / (1000 * 60 * 60);
      return diffHours >= 24;
    });
    if (overdueUnpaid.length > 0) {
      const overdueTotal = overdueUnpaid.reduce((s, i) => s + i.total, 0);
      issues.push({
        id: "overdue-invoices",
        level: "error",
        title: `${overdueUnpaid.length} unpaid for over 24 hours`,
        subtitle: `₹${overdueTotal.toLocaleString("en-IN")} overdue`,
        actionLabel: "View",
        actionHref: "/payments",
      });
    }

    if (uncollectedBookings.length > 0) {
      issues.push({
        id: "unbilled-bookings",
        level: "warning",
        title: `${uncollectedBookings.length} completed bookings not billed`,
        subtitle: "Services completed but no invoice or payment recorded",
        actionLabel: "View",
        actionHref: "/bookings",
      });
    }

    if (billingSettings.defaultGstRate > 0 && !billingSettings.gstin) {
      issues.push({
        id: "missing-gstin",
        level: "warning",
        title: "GST charged but no GSTIN set",
        subtitle: "Add GSTIN in billing settings for tax compliance",
        actionLabel: "Fix",
        actionHref: "/payments",
      });
    }

    // 12. Upcoming Appointments (only open / non-completed/non-cancelled)
    const openAppointments = bookings.filter((b) => {
      const st = (b.status || "").toLowerCase();
      return !st.startsWith("complete") && st !== "cancelled";
    });
    const upcomingAppointments = (openAppointments.length > 0 ? openAppointments : bookings).slice(0, 5);

    return {
      userName,
      stats: {
        collectedToday,
        monthCollection,
        totalRevenue: paymentStats.todayCollection || totalRevenueFallback,
        todaysBookings: todaysBookingsCount,
        totalCustomers,
        avgWaitTime,
      },
      upcomingAppointments,
      topServices: topServices.slice(0, 4),
      paymentsOverview: {
        setupMissing: !billingSettings.upiId && invoices.length === 0,
        unpaidInvoices,
        uncollectedBookings,
        unpaidTotal,
        last7Days,
        last7DaysTotal,
        monthByMethod: {
          upi: upiTotal,
          cash: cashTotal,
          card: cardTotal,
          total: methodTotal,
        },
        issues,
      },
    };
  },
};
