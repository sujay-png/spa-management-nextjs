"use client";

import { useState } from "react";
import {
  User,
  Mail,
  Phone,
  Calendar,
  MapPin,
  FileText,
  Plus,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Customer, CustomerFormValues, CustomerFormErrors } from '@/models/types';
import { validateCustomerForm } from '@/lib/validators';
import { customersService } from "../actions/customers-actions";
import { useErrorAlert } from "@/components/shared/error-alert-provider";

const initialFormValues: CustomerFormValues = {
  fullName: "",
  email: "",
  phone: "",
  dob: "",
  address: "",
  notes: "",
};

interface AddCustomerDialogProps {
  onSubmit?: (customer: Customer) => void;
}

export function AddCustomerDialog({ onSubmit }: AddCustomerDialogProps) {
  const { showError } = useErrorAlert();
  const [open, setOpen] = useState(false);
  const [formValues, setFormValues] = useState<CustomerFormValues>(initialFormValues);
  const [errors, setErrors] = useState<CustomerFormErrors>({});

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      setFormValues(initialFormValues);
      setErrors({});
    }
  };

  const handleChange = (field: keyof CustomerFormValues, value: string) => {
    setFormValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

   const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateCustomerForm(formValues);
    const hasErrors = Object.keys(validationErrors).length > 0;

    if (hasErrors) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);

    try {
      const created = await customersService.create({
        fullName: formValues.fullName,
        email: formValues.email,
        phone: formValues.phone,
        notes: formValues.notes,
      });

      if (onSubmit) {
        onSubmit(created);
      }

      handleOpenChange(false);
    } catch (err: any) {
      showError("Error adding customer: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-xs transition-colors hover:bg-primary/90 cursor-pointer">
          <Plus className="h-4 w-4" />
          <span>Add Customer</span>
        </button>
      </DialogTrigger>

      <DialogContent className="w-full max-w-[560px] gap-0 overflow-hidden rounded-2xl border border-border bg-card p-0 shadow-lg">
        {/* Header */}
        <DialogHeader className="border-b border-border p-6 pb-4">
          <DialogTitle className="text-xl font-heading font-semibold text-foreground">
            Add New Customer
          </DialogTitle>
          <DialogDescription className="mt-1 text-sm font-sans text-muted-foreground">
            Fill in the details below
          </DialogDescription>
        </DialogHeader>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} noValidate>
          <div className="max-h-[calc(85vh-160px)] space-y-4 overflow-y-auto p-6 font-sans">
            {/* Full Name */}
            <div className="space-y-1.5">
              <Label
                htmlFor="fullName"
                className="flex items-center gap-1.5 text-xs font-medium text-foreground"
              >
                <User className="h-3.5 w-3.5 text-muted-foreground" />
                Full Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="fullName"
                value={formValues.fullName}
                onChange={(e) => handleChange("fullName", e.target.value)}
                placeholder="Enter customer name"
                aria-invalid={!!errors.fullName}
                className="h-10 rounded-lg bg-background text-sm"
              />
              {errors.fullName && (
                <p className="text-xs text-destructive">{errors.fullName}</p>
              )}
            </div>

            {/* Email and Phone Number Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Email */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="email"
                  className="flex items-center gap-1.5 text-xs font-medium text-foreground"
                >
                  <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={formValues.email}
                  onChange={(e) => handleChange("email", e.target.value)}
                  placeholder="customer@example.com"
                  aria-invalid={!!errors.email}
                  className="h-10 rounded-lg bg-background text-sm"
                />
                {errors.email && (
                  <p className="text-xs text-destructive">{errors.email}</p>
                )}
              </div>

              {/* Phone */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="phone"
                  className="flex items-center gap-1.5 text-xs font-medium text-foreground"
                >
                  <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                  Phone Number <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formValues.phone}
                  onChange={(e) => handleChange("phone", e.target.value)}
                  placeholder="+91 98765 43210"
                  aria-invalid={!!errors.phone}
                  className="h-10 rounded-lg bg-background text-sm"
                />
                {errors.phone && (
                  <p className="text-xs text-destructive">{errors.phone}</p>
                )}
              </div>
            </div>

            {/* Date of Birth */}
            <div className="space-y-1.5">
              <Label
                htmlFor="dob"
                className="flex items-center gap-1.5 text-xs font-medium text-foreground"
              >
                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                Date of Birth
              </Label>
              <Input
                id="dob"
                type="date"
                value={formValues.dob}
                onChange={(e) => handleChange("dob", e.target.value)}
                className="h-10 rounded-lg bg-background text-sm"
              />
            </div>

            {/* Address */}
            <div className="space-y-1.5">
              <Label
                htmlFor="address"
                className="flex items-center gap-1.5 text-xs font-medium text-foreground"
              >
                <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                Address
              </Label>
              <Textarea
                id="address"
                rows={3}
                value={formValues.address}
                onChange={(e) => handleChange("address", e.target.value)}
                placeholder="Street address, apartment, city..."
                className="resize-none rounded-lg bg-background text-sm"
              />
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
              <Label
                htmlFor="notes"
                className="flex items-center gap-1.5 text-xs font-medium text-foreground"
              >
                <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                Notes
              </Label>
              <Textarea
                id="notes"
                rows={3}
                value={formValues.notes}
                onChange={(e) => handleChange("notes", e.target.value)}
                placeholder="Preferences, allergies, or special requests..."
                className="resize-none rounded-lg bg-background text-sm"
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="border-t border-border bg-card p-4">
            <div className="grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                className="h-10 w-full rounded-xl cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-10 w-full rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? "Creating..." : "Create customer"}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

