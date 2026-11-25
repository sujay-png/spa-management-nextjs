"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Customer } from '@/models/types';
import { formatCurrencyINR } from '@/lib/formatters';
import {
  Calendar,
  Phone,
  Mail,
  Clock,
  Sparkles,
  CreditCard,
  User,
  X,
  FileText,
} from "lucide-react";

interface CustomerDetailsDialogProps {
  customer: Customer | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CustomerDetailsDialog({
  customer,
  open,
  onOpenChange,
}: CustomerDetailsDialogProps) {
  if (!customer) return null;

  const initial = customer.name ? customer.name.charAt(0).toUpperCase() : "C";
  const avgPerBooking =
    customer.totalBookings > 0
      ? Math.round(customer.totalSpent / customer.totalBookings)
      : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full max-w-[92vw] sm:max-w-[520px] max-h-[90vh] overflow-y-auto gap-0 rounded-2xl border border-border bg-card p-0 shadow-xl font-sans">
        {/* Header with Avatar & Status */}
        <div className="border-b border-border bg-muted/20 p-6 pb-5">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-xl font-bold text-primary-foreground shadow-xs">
                {initial}
              </div>
              <div>
                <h2 className="text-xl font-bold text-foreground capitalize leading-tight">
                  {customer.name}
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Customer ID: #CUST-{String(customer.id).length > 8 ? String(customer.id).slice(0, 6).toUpperCase() : String(customer.id).padStart(4, "0")}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <span
                    className={
                      customer.status === "Active"
                        ? "inline-flex items-center gap-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 px-2.5 py-0.5 text-xs font-medium dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800"
                        : "inline-flex items-center gap-1.5 rounded-full bg-neutral-100 text-neutral-600 border border-neutral-200 px-2.5 py-0.5 text-xs font-medium dark:bg-neutral-800 dark:text-neutral-400 dark:border-neutral-700"
                    }
                  >
                    <span
                      className={
                        customer.status === "Active"
                          ? "h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400"
                          : "h-1.5 w-1.5 rounded-full bg-neutral-400"
                      }
                    />
                    {customer.status} Member
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6">
          {/* Key Metrics Grid */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-border bg-background p-3.5 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Bookings
              </p>
              <p className="mt-1 text-2xl font-bold text-foreground tabular-nums">
                {customer.totalBookings}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background p-3.5 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Total Spent
              </p>
              <p className="mt-1 text-2xl font-bold text-foreground tabular-nums">
                {formatCurrencyINR(customer.totalSpent)}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background p-3.5 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Avg. Ticket
              </p>
              <p className="mt-1 text-2xl font-bold text-foreground tabular-nums">
                {formatCurrencyINR(avgPerBooking)}
              </p>
            </div>
          </div>

          {/* Details list */}
          <div className="rounded-xl border border-border divide-y divide-border text-sm overflow-hidden bg-background">
            <div className="flex items-center justify-between p-3.5">
              <div className="flex items-center gap-2.5 text-muted-foreground">
                <Phone className="h-4 w-4" />
                <span>Phone Number</span>
              </div>
              <span className="font-medium text-foreground">
                {customer.phone && customer.phone !== "-"
                  ? customer.phone
                  : "Not provided"}
              </span>
            </div>

            <div className="flex items-center justify-between p-3.5">
              <div className="flex items-center gap-2.5 text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span>Last Visit</span>
              </div>
              <span className="font-medium text-foreground">
                {customer.lastVisit || "No visits yet"}
              </span>
            </div>

            <div className="flex items-center justify-between p-3.5">
              <div className="flex items-center gap-2.5 text-muted-foreground">
                <Sparkles className="h-4 w-4" />
                <span>Preferred Therapist</span>
              </div>
              <span className="font-medium text-foreground">Diya</span>
            </div>
          </div>

          {/* Customer Notes */}
          <div className="rounded-xl bg-secondary/40 p-4 border border-border/60">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <FileText className="h-3.5 w-3.5" />
              <span>Notes & Preferences</span>
            </div>
            <p className="mt-1.5 text-sm text-foreground/80 leading-relaxed">
              Prefers aromatherapy oils and evening booking slots. Allergic to harsh fragrances.
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="border-t border-border bg-muted/10 p-4 flex items-center justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-xl cursor-pointer"
          >
            Close
          </Button>
          <Button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
          >
            Book Appointment
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

