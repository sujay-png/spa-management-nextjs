"use client";

import { useState, useEffect } from "react";
import { X, Calendar, Clock, User, Phone, Sparkles } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Booking, BookingStatus, PaymentStatus } from "@/models/types";
import { bookingsService } from "../actions/bookings-actions";

interface EditBookingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  booking: Booking | null;
  onSuccess: (updatedBooking: Booking) => void;
}

export function EditBookingDialog({
  open,
  onOpenChange,
  booking,
  onSuccess,
}: EditBookingDialogProps) {
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [service, setService] = useState("");
  const [therapist, setTherapist] = useState("");
  const [therapistList, setTherapistList] = useState<string[]>([]);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("Unpaid");
  const [status, setStatus] = useState<BookingStatus>("Pending");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load therapists/staff names from database
  useEffect(() => {
    async function loadTherapists() {
      try {
        const list = await bookingsService.getTherapists();
        if (list && list.length > 0) {
          setTherapistList(list);
        }
      } catch (err) {
        console.error("Failed to load therapists:", err);
      }
    }
    loadTherapists();
  }, []);

  // Sync state whenever the selected booking changes
  useEffect(() => {
    if (booking) {
      setCustomerName(booking.customerName || "");
      setPhone(booking.phone === "-" ? "" : booking.phone || "");
      setService(booking.service || "");
      setTherapist(
        booking.therapist && booking.therapist !== "Unassigned"
          ? booking.therapist
          : ""
      );
      setPaymentStatus(booking.paymentStatus || "Unpaid");
      setStatus(booking.status || "Pending");
      setDate(booking.date || "06-11-2026");
      setTime(booking.time || "04:00 PM - 05:00 PM");
      setError(null);
    }
  }, [booking, therapistList]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking) return;

    if (!customerName.trim()) {
      setError("Please enter customer name");
      return;
    }
    if (!service.trim()) {
      setError("Please specify at least one service");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const updated = await bookingsService.update(booking.id, {
        customerName: customerName.trim(),
        phone: phone.trim() || "-",
        service: service.trim(),
        therapist: therapist.trim(),
        paymentStatus,
        status,
        date: date.trim(),
        time: time.trim(),
      });

      onSuccess(updated);
      onOpenChange(false);
    } catch (err: any) {
      setError(err.message || "Failed to update booking");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="w-[95vw] max-w-[520px] gap-0 overflow-hidden rounded-2xl border border-border bg-card p-0 shadow-2xl font-sans"
      >
        {/* Header */}
        <div className="flex items-center justify-between bg-primary px-6 py-4 text-primary-foreground">
          <div className="flex flex-col">
            <DialogTitle className="text-lg font-semibold tracking-tight text-white">
              Edit Booking
            </DialogTitle>
            <span className="text-xs text-white/80">
              Booking ID: {booking?.bookingId || `BK${String(booking?.id || "").padStart(4, "0")}`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-md p-1 text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive">
              {error}
            </div>
          )}

          {/* Customer Name */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-primary" />
              Customer Name
            </Label>
            <Input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g. Anas"
              className="h-10 text-sm bg-background border-border"
            />
          </div>

          {/* Phone */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-primary" />
              Phone Number
            </Label>
            <Input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="h-10 text-sm bg-background border-border"
            />
          </div>

          {/* Service Name (from Services form) */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Service Name(s)
            </Label>
            <Input
              type="text"
              required
              value={service}
              onChange={(e) => setService(e.target.value)}
              placeholder="e.g. AROMATHERAPY MASSAGE"
              className="h-10 text-sm bg-background border-border"
            />
            <p className="text-[11px] text-muted-foreground">
              Originally selected from the services catalog. You can add or rename services here.
            </p>
          </div>

          {/* Assigned Therapist */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              Assigned Therapist
            </Label>
            <select
              value={therapist}
              onChange={(e) => setTherapist(e.target.value)}
              className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground focus:outline-hidden focus:ring-2 focus:ring-ring"
            >
              <option value="">Unassigned</option>
              {therapist && !therapistList.includes(therapist) && (
                <option value={therapist}>{therapist}</option>
              )}
              {therapistList.map((tName) => (
                <option key={tName} value={tName}>
                  {tName}
                </option>
              ))}
            </select>
          </div>

          {/* Date & Time Row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-primary" />
                Date
              </Label>
              <Input
                type="text"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                placeholder="06-11-2026"
                className="h-10 text-sm bg-background border-border"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-primary" />
                Time Slot
              </Label>
              <Input
                type="text"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="04:00 PM - 05:00 PM"
                className="h-10 text-sm bg-background border-border"
              />
            </div>
          </div>

          {/* Payment Status & Booking Status Row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Payment Status
              </Label>
              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground focus:outline-hidden focus:ring-2 focus:ring-ring"
              >
                <option value="Unpaid">Unpaid</option>
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
                <option value="Refunded">Refunded</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Service Status
              </Label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as BookingStatus)}
                className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground focus:outline-hidden focus:ring-2 focus:ring-ring"
              >
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="text-xs h-9 px-4 cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="text-xs h-9 px-5 bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
            >
              {isSubmitting ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
