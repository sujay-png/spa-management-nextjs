"use client";

import { useState, useMemo, useEffect } from "react";
import {
  Search,
  ChevronDown,
  Calendar,
  Clock,
  MoreVertical,
  Trash2,
  Pencil,
  CreditCard,
  CheckCircle2,
  Sparkles,
  AlertCircle,
  Users,
} from "lucide-react";
import { Booking, BookingStatus } from "@/models/types";
import { bookingsService } from "./actions/bookings-actions";
import { StatCard } from "@/components/shared/stat-card";
import { useErrorAlert } from "@/components/shared/error-alert-provider";
import { EditBookingDialog } from "./components/edit-booking-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function formatDateDMY(dateStr?: string): string {
  if (!dateStr) return "Today";
  try {
    const parts = dateStr.split("-");
    if (parts.length === 3) {
      // If YYYY-MM-DD
      if (parts[0].length === 4) {
        return `${parts[2].padStart(2, "0")}-${parts[1].padStart(2, "0")}-${parts[0]}`;
      }
      // If DD-MM-YYYY
      return `${parts[0].padStart(2, "0")}-${parts[1].padStart(2, "0")}-${parts[2]}`;
    }
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      const dd = String(d.getDate()).padStart(2, "0");
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const yyyy = d.getFullYear();
      return `${dd}-${mm}-${yyyy}`;
    }
    return dateStr;
  } catch {
    return dateStr;
  }
}

export default function BookingsPage() {
  const { showError, confirm } = useErrorAlert();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  // Load live bookings from Supabase on mount
  useEffect(() => {
    async function loadBookings() {
      setIsLoading(true);
      try {
        const data = await bookingsService.getAll();
        setBookings(data || []);
      } catch (err: any) {
        console.error("Failed to load bookings from Supabase:", err);
      } finally {
        setIsLoading(false);
      }
    }

    loadBookings();
  }, []);

  const handleUpdateStatus = async (id: string, newStatus: BookingStatus) => {
    try {
      await bookingsService.updateStatus(id, newStatus);

      setBookings((prev) =>
        prev.map((b) => (b.id === id ? { ...b, status: newStatus } : b))
      );
    } catch (err: any) {
      showError("Failed to update status: " + err.message);
    }
  };

  const handleDeleteBooking = async (id: string) => {
    const confirmed = await confirm({
      title: "Delete booking",
      description: "Are you sure you want to delete this booking?",
    });
    if (!confirmed) return;

    try {
      await bookingsService.delete(id);
      setBookings((prev) => prev.filter((b) => b.id !== id));
    } catch (err: any) {
      showError("Failed to delete booking: " + err.message);
    }
  };

  const stats = useMemo(() => {
    return bookingsService.computeStats(bookings);
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((booking) => {
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        booking.customerName.toLowerCase().includes(query) ||
        (booking.phone && booking.phone.includes(query)) ||
        (booking.bookingId && booking.bookingId.toLowerCase().includes(query)) ||
        booking.service.toLowerCase().includes(query) ||
        booking.therapist.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "All" ||
        booking.status.toLowerCase() === statusFilter.toLowerCase();

      return matchesSearch && matchesStatus;
    });
  }, [bookings, searchQuery, statusFilter]);

  // Reset to page 1 when filter/search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredBookings.length / pageSize));
  const paginatedBookings = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredBookings.slice(start, start + pageSize);
  }, [filteredBookings, currentPage, pageSize]);

  return (
    <div className="space-y-6">
      {/* 1. Page Header matching Flutter */}
      <div>
        <h1 className="text-[28px] sm:text-[32px] font-heading font-semibold tracking-tight text-foreground leading-tight">
          Bookings
        </h1>
        <p className="mt-1 text-[15px] sm:text-[16px] text-muted-foreground leading-normal">
          Manage all your spa appointments
        </p>
      </div>

      {/* 2. Stat Cards Row: Full-width space-between */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5 w-full">
        <StatCard
          label="Total Bookings"
          value={isLoading ? "..." : stats.total}
          icon={Calendar}
          highlight
        />
        <StatCard
          label="Confirmed"
          value={isLoading ? "..." : stats.confirmed}
          icon={CheckCircle2}
        />
        <StatCard
          label="Waiting (Pending)"
          value={isLoading ? "..." : stats.pending}
          icon={Clock}
        />
        <StatCard
          label="Completed"
          value={isLoading ? "..." : stats.completed}
          icon={Sparkles}
        />
        <StatCard
          label="Cancelled"
          value={isLoading ? "..." : stats.cancelled}
          icon={AlertCircle}
        />
      </div>

      {/* 3. Search & Filter Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {/* Search input with leading icon */}
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by customer, phone or bookingId…"
            className="w-full h-11 rounded-xl border border-border bg-secondary/40 pl-11 pr-4 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:border-foreground/30 focus:bg-card"
          />
        </div>

        {/* Status Dropdown */}
        <div className="relative w-full sm:w-40">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full h-11 appearance-none rounded-xl border border-border bg-secondary/40 px-4 pr-10 text-sm font-medium text-foreground outline-none transition-colors focus:border-foreground/30 focus:bg-card cursor-pointer"
          >
            <option value="All">All Status</option>
            <option value="Pending">Pending</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        </div>
      </div>

      {/* 4. Bookings Table Card matching booking_tabel.dart */}
      <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/20">
                <th className="px-6 py-3.5 text-[11px] font-bold tracking-wider text-muted-foreground uppercase whitespace-nowrap">
                  Booking ID
                </th>
                <th className="px-6 py-3.5 text-[11px] font-bold tracking-wider text-muted-foreground uppercase whitespace-nowrap">
                  Customer
                </th>
                <th className="px-6 py-3.5 text-[11px] font-bold tracking-wider text-muted-foreground uppercase whitespace-nowrap">
                  Service
                </th>
                <th className="px-6 py-3.5 text-[11px] font-bold tracking-wider text-muted-foreground uppercase whitespace-nowrap">
                  Therapist
                </th>
                <th className="px-6 py-3.5 text-[11px] font-bold tracking-wider text-muted-foreground uppercase whitespace-nowrap">
                  Channel
                </th>
                <th className="px-6 py-3.5 text-[11px] font-bold tracking-wider text-muted-foreground uppercase whitespace-nowrap">
                  Payment Status
                </th>
                <th className="px-6 py-3.5 text-[11px] font-bold tracking-wider text-muted-foreground uppercase whitespace-nowrap">
                  Date & Time
                </th>
                <th className="px-6 py-3.5 text-[11px] font-bold tracking-wider text-muted-foreground uppercase whitespace-nowrap text-right">
                  Service Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-24 text-center text-sm font-medium text-muted-foreground">
                    Loading appointments from database...
                  </td>
                </tr>
              ) : paginatedBookings.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-24 text-center text-sm font-medium text-muted-foreground">
                    <p className="font-semibold text-foreground">No bookings found</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Go to the Services menu to select treatments and create an appointment.
                    </p>
                  </td>
                </tr>
              ) : (
                paginatedBookings.map((booking) => {
                  const isPaid = booking.paymentStatus === "Paid";
                  const isPendingPay = booking.paymentStatus === "Pending";

                  return (
                    <tr key={booking.id} className="transition-colors hover:bg-muted/30">
                      {/* 1. Booking ID (Formatted as #0001 or Bk-XXXX) */}
                      <td className="px-6 py-4 text-sm font-bold text-foreground whitespace-nowrap">
                        {booking.bookingId || `BK${String(booking.id).padStart(4, "0")}`}
                      </td>

                      {/* 2. Customer: Name + Phone */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-foreground">
                            {booking.customerName}
                          </span>
                          <span className="text-xs text-muted-foreground mt-0.5">
                            {booking.phone || "-"}
                          </span>
                        </div>
                      </td>

                      {/* 3. Service: Name + Duration */}
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-foreground">
                            {booking.service}
                          </span>
                          <span className="text-xs text-muted-foreground mt-0.5">
                            {booking.serviceDuration || "60 min"}
                          </span>
                        </div>
                      </td>

                      {/* 4. Therapist */}
                      <td className="px-6 py-4 text-sm text-foreground whitespace-nowrap">
                        {booking.therapist}
                      </td>

                      {/* 5. Channel */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold border ${
                            booking.channel === "Website"
                              ? "bg-sky-50 text-sky-700 border-sky-200"
                              : "bg-secondary text-foreground border-border"
                          }`}
                        >
                          {booking.channel || "Web App"}
                        </span>
                      </td>

                      {/* 6. Payment Status */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold border ${
                            isPaid
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : isPendingPay
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : "bg-rose-50 text-rose-700 border-rose-200"
                          }`}
                        >
                          <CreditCard className="h-3 w-3" />
                          <span>
                            {isPaid
                              ? booking.paymentMethod
                                ? `Paid (${booking.paymentMethod})`
                                : "Paid"
                              : isPendingPay
                              ? "Pending"
                              : "Unpaid"}
                          </span>
                        </span>
                      </td>

                      {/* 6. Date & Time matching Flutter */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-col gap-1 text-xs text-muted-foreground">
                          <div className="flex items-center gap-1.5 font-medium text-foreground">
                            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>{formatDateDMY(booking.date)}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-muted-foreground">
                            <Clock className="h-3.5 w-3.5" />
                            <span>{booking.time}</span>
                          </div>
                        </div>
                      </td>

                      {/* 7. Service Status & Row Action Menu */}
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {/* Status Dropdown Pill */}
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button
                                type="button"
                                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                                  booking.status === "Completed"
                                    ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                                    : booking.status === "Confirmed"
                                    ? "bg-sky-100/80 text-sky-800 hover:bg-sky-200/80"
                                    : booking.status === "Cancelled"
                                    ? "bg-rose-100 text-rose-800 hover:bg-rose-200"
                                    : "bg-amber-100 text-amber-800 hover:bg-amber-200"
                                }`}
                              >
                                <span>{booking.status}</span>
                                <ChevronDown className="h-3 w-3" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-36 rounded-xl p-1 shadow-md">
                              {(["Pending", "Confirmed", "Completed", "Cancelled"] as BookingStatus[]).map(
                                (st) => (
                                  <DropdownMenuItem
                                    key={st}
                                    onClick={() => handleUpdateStatus(booking.id, st)}
                                    className="text-xs font-medium cursor-pointer"
                                  >
                                    {st}
                                  </DropdownMenuItem>
                                )
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>

                          {/* 3-dots Action Menu */}
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button
                                type="button"
                                aria-label="Booking options"
                                className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                              >
                                <MoreVertical className="h-4 w-4" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-36 rounded-xl p-1 shadow-md">
                              <DropdownMenuItem
                                onClick={() => setEditingBooking(booking)}
                                className="flex items-center gap-2 text-xs font-medium cursor-pointer"
                              >
                                <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                                <span>Edit</span>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => handleDeleteBooking(booking.id)}
                                className="flex items-center gap-2 text-xs font-medium text-destructive focus:text-destructive cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5 text-destructive" />
                                <span>Delete</span>
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 5. Active Pagination Footer */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-border px-6 py-4 text-xs text-muted-foreground">
          <span>
            Showing{" "}
            {filteredBookings.length > 0 ? (currentPage - 1) * pageSize + 1 : 0}
            -
            {Math.min(currentPage * pageSize, filteredBookings.length)} of{" "}
            {filteredBookings.length} entries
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

      {/* 6. Edit Booking Dialog */}
      <EditBookingDialog
        open={!!editingBooking}
        onOpenChange={(open) => !open && setEditingBooking(null)}
        booking={editingBooking}
        onSuccess={(updatedBooking) => {
          setBookings((prev) =>
            prev.map((b) => (b.id === updatedBooking.id ? updatedBooking : b))
          );
        }}
      />
    </div>
  );
}
