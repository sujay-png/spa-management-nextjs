"use client";

import { useState, useEffect, useMemo } from "react";
import {
  CreditCard,
  Plus,
  Settings,
  Search,
  Receipt,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  QrCode,
  Banknote,
  IndianRupee,
  FileSpreadsheet,
  Ban,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Invoice, PaymentStats, PaymentMethod, BillingSettings } from "@/models/types";
import { paymentsService } from "./actions/payments-actions";
import { StatCard } from "@/components/shared/stat-card";
import { NewBillDialog } from "./components/new-bill-dialog";
import { BillingSettingsDialog } from "./components/billing-settings-dialog";
import { CaReportDialog } from "./components/ca-report-dialog";
import { InvoiceDetailDialog } from "./components/invoice-detail-dialog";

export default function PaymentsPage() {
  const [mounted, setMounted] = useState(false);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [payingInvoice, setPayingInvoice] = useState<Invoice | null>(null);
  const [settings, setSettings] = useState<BillingSettings | undefined>(undefined);
  const [stats, setStats] = useState<PaymentStats>({
    todayCollection: 0,
    todayPaidCount: 0,
    monthCollection: 0,
    monthGst: 0,
    unpaidTotal: 0,
    unpaidCount: 0,
    averageTicket: 0,
  });
  const [loading, setLoading] = useState(true);

  // Filters
  const [periodFilter, setPeriodFilter] = useState<"Today" | "Week" | "Month" | "All">("Month");
  const [statusFilter, setStatusFilter] = useState<"All" | "Paid" | "Unpaid">("All");
  const [methodFilter, setMethodFilter] = useState<"All" | PaymentMethod>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  // Dialogs
  const [isNewBillOpen, setIsNewBillOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [invData, bSettings] = await Promise.all([
        paymentsService.getInvoices(),
        paymentsService.getBillingSettings().catch(() => undefined),
      ]);
      setInvoices(invData);
      setSettings(bSettings);
      const computedStats = paymentsService.computeStats(invData);
      setStats(computedStats);
    } catch (err) {
      console.error("Failed to load payments data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setMounted(true);
    loadData();
  }, []);

  const filteredInvoices = useMemo(() => {
    if (!mounted) return invoices;
    const now = new Date();
    return invoices.filter((inv) => {
      // Period filter
      if (periodFilter !== "All" && inv.createdAt) {
        const invDate = new Date(inv.createdAt);
        if (periodFilter === "Today") {
          const isToday =
            invDate.getDate() === now.getDate() &&
            invDate.getMonth() === now.getMonth() &&
            invDate.getFullYear() === now.getFullYear();
          if (!isToday) return false;
        } else if (periodFilter === "Week") {
          const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          if (invDate < oneWeekAgo) return false;
        } else if (periodFilter === "Month") {
          const isThisMonth =
            invDate.getMonth() === now.getMonth() &&
            invDate.getFullYear() === now.getFullYear();
          if (!isThisMonth) return false;
        }
      }

      // Status filter
      if (statusFilter !== "All") {
        if (statusFilter === "Paid" && inv.paymentStatus !== "paid") return false;
        if (statusFilter === "Unpaid" && inv.paymentStatus === "paid") return false;
      }

      // Method filter
      if (methodFilter !== "All" && inv.paymentMethod !== methodFilter) {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesClient = (inv.customerName || "").toLowerCase().includes(q);
        const matchesNum = (inv.invoiceNumber || "").toLowerCase().includes(q);
        const matchesPhone = (inv.customerPhone || "").toLowerCase().includes(q);
        if (!matchesClient && !matchesNum && !matchesPhone) return false;
      }

      return true;
    });
  }, [invoices, periodFilter, statusFilter, methodFilter, searchQuery, mounted]);

  useEffect(() => {
    setCurrentPage(1);
  }, [periodFilter, statusFilter, methodFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredInvoices.length / pageSize));
  const paginatedInvoices = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredInvoices.slice(start, start + pageSize);
  }, [filteredInvoices, currentPage]);

  const handleRowClick = (inv: Invoice) => {
    if (inv.paymentStatus === "unpaid") {
      setPayingInvoice(inv);
      setIsNewBillOpen(true);
      return;
    }
    setSelectedInvoice(inv);
    setIsDetailOpen(true);
  };

  const getMethodBadge = (method?: PaymentMethod) => {
    switch (method) {
      case "UPI":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-secondary text-foreground border border-border">
            <QrCode className="w-3.5 h-3.5" /> UPI
          </span>
        );
      case "Cash":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-secondary text-foreground border border-border">
            <Banknote className="w-3.5 h-3.5" /> Cash
          </span>
        );
      case "Card":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-secondary text-foreground border border-border">
            <CreditCard className="w-3.5 h-3.5" /> Card
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-secondary text-muted-foreground border border-border">
            {method || "—"}
          </span>
        );
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* 1. Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-heading font-semibold tracking-tight text-foreground leading-tight">
            Payments & Invoices
          </h1>
          <p className="mt-1 text-[16px] text-muted-foreground leading-normal">
            Track client billing, generate invoices, and record UPI, Cash & Card payments
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            onClick={() => setIsExportOpen(true)}
            className="h-10 px-4 rounded-xl border-border bg-card text-foreground hover:bg-secondary font-medium transition-colors shadow-2xs"
          >
            <FileSpreadsheet className="w-4 h-4 mr-2 text-muted-foreground" />
            Export Reports
          </Button>
          <Button
            variant="outline"
            onClick={() => setIsSettingsOpen(true)}
            className="h-10 px-4 rounded-xl border-border bg-card text-foreground hover:bg-secondary font-medium transition-colors shadow-2xs"
          >
            <Settings className="w-4 h-4 mr-2 text-muted-foreground" />
            Billing Settings
          </Button>
          <Button
            onClick={() => setIsNewBillOpen(true)}
            className="h-10 px-5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-medium transition-colors shadow-2xs"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Bill
          </Button>
        </div>
      </div>

      {/* 2. 4 Stat Cards: Full-Width Space-Between Layout */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 w-full">
        <StatCard
          label="Collected Today"
          value={loading ? "..." : `₹${stats.todayCollection.toLocaleString("en-IN")}`}
          icon={TrendingUp}
          highlight
        />
        <StatCard
          label="This Month"
          value={loading ? "..." : `₹${stats.monthCollection.toLocaleString("en-IN")}`}
          icon={Receipt}
        />
        <StatCard
          label="Unpaid Dues"
          value={loading ? "..." : `₹${stats.unpaidTotal.toLocaleString("en-IN")}`}
          icon={Clock}
        />
        <StatCard
          label="Avg. Bill"
          value={loading ? "..." : `₹${stats.averageTicket.toLocaleString("en-IN")}`}
          icon={IndianRupee}
        />
      </div>

      {/* 3. Filters & Search Toolbar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 p-4 rounded-2xl border border-border bg-card shadow-2xs">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Period selector */}
          <div className="inline-flex rounded-xl border border-border bg-secondary/50 p-1">
            {(["Today", "Week", "Month", "All"] as const).map((period) => (
              <button
                key={period}
                type="button"
                onClick={() => setPeriodFilter(period)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  periodFilter === period
                    ? "bg-card text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {period}
              </button>
            ))}
          </div>

          {/* Status selector */}
          <div className="inline-flex rounded-xl border border-border bg-secondary/50 p-1">
            {(["All", "Paid", "Unpaid"] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  statusFilter === status
                    ? "bg-card text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          {/* Method selector */}
          <div className="inline-flex rounded-xl border border-border bg-secondary/50 p-1">
            {(["All", "UPI", "Cash", "Card"] as const).map((method) => (
              <button
                key={method}
                type="button"
                onClick={() => setMethodFilter(method as "All" | PaymentMethod)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  methodFilter === method
                    ? "bg-card text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {method}
              </button>
            ))}
          </div>
        </div>

        {/* Search input & Refresh */}
        <div className="flex items-center gap-2">
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search invoice, client, phone..."
              className="pl-10 h-10 rounded-xl border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring"
            />
          </div>
          <Button
            variant="outline"
            onClick={loadData}
            disabled={loading}
            className="h-10 w-10 p-0 rounded-xl border-border bg-card text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer shadow-2xs"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {/* 4. Invoices Table Card */}
      <div className="rounded-2xl border border-border bg-card shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/20">
                <th className="px-6 py-4 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase whitespace-nowrap">
                  Invoice #
                </th>
                <th className="px-6 py-4 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase whitespace-nowrap">
                  Client
                </th>
                <th className="px-6 py-4 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase whitespace-nowrap">
                  Date & Time
                </th>
                <th className="px-6 py-4 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase whitespace-nowrap">
                  Items / Services
                </th>
                <th className="px-6 py-4 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase whitespace-nowrap">
                  Method
                </th>
                <th className="px-6 py-4 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase whitespace-nowrap">
                  Status
                </th>
                <th className="px-6 py-4 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase whitespace-nowrap text-right">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm text-foreground">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-24 text-center text-sm font-medium text-muted-foreground">
                    <Receipt className="w-8 h-8 mx-auto mb-2 opacity-30 animate-pulse" />
                    Loading invoices from database...
                  </td>
                </tr>
              ) : filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-24 text-center text-sm font-medium text-muted-foreground">
                    <Receipt className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    No invoices match the selected filters.
                  </td>
                </tr>
              ) : (
                paginatedInvoices.map((inv) => {
                  const dateStr =
                    mounted && inv.createdAt
                      ? new Date(inv.createdAt).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "—";

                  return (
                    <tr
                      key={inv.id}
                      onClick={() => handleRowClick(inv)}
                      className="hover:bg-muted/30 transition-colors cursor-pointer"
                    >
                      <td className="px-6 py-4 font-mono font-medium text-foreground">
                        {inv.invoiceNumber}
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-semibold text-foreground">
                          {inv.customerName || "Walk-in Guest"}
                        </div>
                        {inv.customerPhone && (
                          <div className="text-xs text-muted-foreground mt-0.5">
                            {inv.customerPhone}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-xs text-muted-foreground whitespace-nowrap">
                        {dateStr}
                      </td>
                      <td className="px-6 py-4 max-w-xs truncate text-xs text-foreground">
                        {inv.items && inv.items.length > 0
                          ? inv.items.map((it) => it.description).join(", ")
                          : "General Service"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getMethodBadge(inv.paymentMethod)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {inv.paymentStatus === "paid" ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-secondary text-foreground border border-border">
                            <CheckCircle2 className="w-3.5 h-3.5 text-foreground" /> Paid
                          </span>
                        ) : inv.paymentStatus === "void" ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-muted/60 text-muted-foreground border border-border">
                            <Ban className="w-3.5 h-3.5" /> Void
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-muted/60 text-muted-foreground border border-border">
                            <AlertCircle className="w-3.5 h-3.5 text-muted-foreground" /> Unpaid
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-foreground tabular-nums">
                        ₹{(inv.total || 0).toLocaleString("en-IN")}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-border px-6 py-4 text-xs text-muted-foreground">
          <span>
            Showing{" "}
            {filteredInvoices.length > 0 ? (currentPage - 1) * pageSize + 1 : 0}
            -
            {Math.min(currentPage * pageSize, filteredInvoices.length)} of{" "}
            {filteredInvoices.length} entries
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className={`rounded-full border border-border px-3.5 py-1 text-xs font-medium transition-colors ${
                currentPage <= 1
                  ? "opacity-50 cursor-not-allowed text-muted-foreground"
                  : "text-foreground hover:bg-muted cursor-pointer"
              }`}
            >
              Previous
            </button>
            <span className="text-xs font-medium text-foreground">
              Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className={`rounded-full border border-border px-3.5 py-1 text-xs font-medium transition-colors ${
                currentPage >= totalPages
                  ? "opacity-50 cursor-not-allowed text-muted-foreground"
                  : "text-foreground hover:bg-muted cursor-pointer"
              }`}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Dialogs */}
      <NewBillDialog
        open={isNewBillOpen}
        onOpenChange={(open) => {
          setIsNewBillOpen(open);
          if (!open) setPayingInvoice(null);
        }}
        initialInvoice={payingInvoice || undefined}
        settings={settings}
        onInvoiceCreated={(newInv) => {
          setInvoices((prev) => {
            const exists = prev.some((inv) => inv.id === newInv.id);
            const updated = exists
              ? prev.map((inv) => (inv.id === newInv.id ? newInv : inv))
              : [newInv, ...prev];
            setStats(paymentsService.computeStats(updated));
            return updated;
          });
        }}
      />

      {isSettingsOpen && (
        <BillingSettingsDialog
          open={isSettingsOpen}
          onOpenChange={setIsSettingsOpen}
          onSaved={(newSettings) => setSettings(newSettings)}
        />
      )}

      {isExportOpen && (
        <CaReportDialog
          open={isExportOpen}
          onOpenChange={setIsExportOpen}
          invoices={invoices}
          settings={settings}
        />
      )}

      {isDetailOpen && (
        <InvoiceDetailDialog
          open={isDetailOpen}
          onOpenChange={setIsDetailOpen}
          invoice={selectedInvoice}
          settings={settings}
          onInvoiceVoided={(id) => {
            setInvoices((prev) =>
              prev.map((i) => (i.id === id ? { ...i, paymentStatus: "void" } : i))
            );
          }}
        />
      )}
    </div>
  );
}
