"use client";

import { useState, useEffect } from "react";
import { User, Mail, Phone, FileText } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Customer } from "@/models/types";
import { customersService } from "../actions/customers-actions";

interface EditCustomerDialogProps {
  customer: Customer | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdateCustomer: (updated: Customer) => void;
}

export function EditCustomerDialog({
  customer,
  open,
  onOpenChange,
  onUpdateCustomer,
}: EditCustomerDialogProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<"Active" | "Inactive">("Active");
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    if (customer) {
      setName(customer.name);
      setPhone(customer.phone === "-" ? "" : customer.phone);
      setEmail("");
      setNotes("");
      setStatus(customer.status);
      setErrors({});
      setServerError(null);
    }
  }, [customer]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    if (!customer?.id) {
      setServerError("Invalid customer ID.");
      return;
    }

    const validationErrors: { name?: string; phone?: string } = {};
    if (!name.trim()) validationErrors.name = "Full name is required";
    if (!phone.trim()) validationErrors.phone = "Phone number is required";

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);

    try {
      const updated = await customersService.update(customer.id, {
        fullName: name,
        phone: phone,
        email: email || undefined,
        notes: notes || undefined,
        status: status,
      });

      onUpdateCustomer({
        ...updated,
        totalBookings: customer.totalBookings,
        totalSpent: customer.totalSpent,
        lastVisit: customer.lastVisit,
      });
      onOpenChange(false);
    } catch (err: any) {
      setServerError(err.message || "Failed to update customer");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full max-w-[560px] gap-0 overflow-hidden rounded-2xl border border-border bg-card p-0 shadow-lg font-sans">
        {/* Header */}
        <DialogHeader className="border-b border-border p-6 pb-4">
          <DialogTitle className="text-xl font-heading font-semibold text-foreground">
            Edit Customer Details
          </DialogTitle>
          <DialogDescription className="mt-1 text-sm text-muted-foreground">
            Update contact information and membership status
          </DialogDescription>
        </DialogHeader>

        {/* Form Body */}
        <form onSubmit={handleSubmit} noValidate>
          <div className="max-h-[calc(85vh-160px)] space-y-4 overflow-y-auto p-6">
            {/* Full Name */}
            <div className="space-y-1.5">
              <Label
                htmlFor="editCustomerFullName"
                className="flex items-center gap-1.5 text-xs font-medium text-foreground"
              >
                <User className="h-3.5 w-3.5 text-muted-foreground" />
                Full Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="editCustomerFullName"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                }}
                placeholder="Enter customer name"
                className="h-10 rounded-lg bg-background text-sm"
              />
              {errors.name && (
                <p className="text-xs text-destructive">{errors.name}</p>
              )}
            </div>

            {/* Email and Phone Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label
                  htmlFor="editCustomerPhone"
                  className="flex items-center gap-1.5 text-xs font-medium text-foreground"
                >
                  <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                  Phone Number <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="editCustomerPhone"
                  type="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                  }}
                  placeholder="+91 98765 43210"
                  className="h-10 rounded-lg bg-background text-sm"
                />
                {errors.phone && (
                  <p className="text-xs text-destructive">{errors.phone}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="editCustomerEmail"
                  className="flex items-center gap-1.5 text-xs font-medium text-foreground"
                >
                  <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                  Email
                </Label>
                <Input
                  id="editCustomerEmail"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="customer@example.com"
                  className="h-10 rounded-lg bg-background text-sm"
                />
              </div>
            </div>

            {/* Status Select */}
            <div className="space-y-1.5">
              <Label
                htmlFor="editCustomerStatus"
                className="text-xs font-medium text-foreground"
              >
                Status
              </Label>
              <select
                id="editCustomerStatus"
                value={status}
                onChange={(e) => setStatus(e.target.value as "Active" | "Inactive")}
                className="h-10 w-full appearance-none rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none transition-colors focus:border-foreground/30 cursor-pointer"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
              <Label
                htmlFor="editCustomerNotes"
                className="flex items-center gap-1.5 text-xs font-medium text-foreground"
              >
                <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                Notes / Special Requests
              </Label>
              <Textarea
                id="editCustomerNotes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Allergies, preferences..."
                className="min-h-[80px] rounded-lg bg-background text-sm resize-none"
              />
            </div>

            {serverError && (
              <p className="text-xs text-destructive font-medium">{serverError}</p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 border-t border-border bg-muted/20 px-6 py-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-lg"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {isSubmitting ? "Updating..." : "Update Customer"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

