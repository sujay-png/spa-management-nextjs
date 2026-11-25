"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StaffFormValues, StaffMember, StaffStatus } from '@/models/types';
import { staffService } from "../actions/staff-actions";

const initialFormValues: StaffFormValues = {
  name: "",
  email: "",
  phone: "",
  role: "",
  department: "",
  status: "Available",
};

interface AddStaffDialogProps {
  onAddStaff?: (staff: StaffMember) => void;
}

export function AddStaffDialog({ onAddStaff }: AddStaffDialogProps) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<StaffFormValues>(initialFormValues);
  const [errors, setErrors] = useState<{ name?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      setForm(initialFormValues);
      setErrors({});
      setServerError(null);
      setIsSubmitting(false);
    }
  };

  const handleChange = (field: keyof StaffFormValues, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (field === "name" && errors.name) {
      setErrors({});
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    if (!form.name.trim()) {
      setErrors({ name: "Full name is required" });
      return;
    }

    setIsSubmitting(true);

    try {
      const created = await staffService.create({
        name: form.name,
        role: form.role,
        department: form.department,
        email: form.email,
        phone: form.phone,
        status: form.status,
      });

      if (onAddStaff) {
        onAddStaff(created);
      }

      handleOpenChange(false);
    } catch (err: any) {
      setServerError(err.message || "Failed to save staff member");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-xs transition-colors hover:bg-primary/90 cursor-pointer">
          <Plus className="h-4 w-4" />
          <span>Add Staff</span>
        </button>
      </DialogTrigger>

      <DialogContent
        showCloseButton={false}
        className="w-[95vw] max-w-[560px] sm:max-w-[560px] gap-0 overflow-hidden rounded-2xl border border-border bg-card p-0 shadow-2xl"
      >
        {/* Solid Earthy Brown Header matching screenshot */}
        <div className="flex items-center justify-between bg-primary px-6 py-4 text-primary-foreground">
          <DialogTitle className="text-lg font-semibold tracking-tight text-white">
            Add New Staff Member
          </DialogTitle>
          <button
            type="button"
            onClick={() => handleOpenChange(false)}
            className="rounded-md p-1 text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body matching screenshot */}
        <form onSubmit={handleSubmit} noValidate>
          <div className="space-y-4 p-6 font-sans">
            {/* Full Name */}
            <div className="space-y-1.5">
              <Label
                htmlFor="staffFullName"
                className="text-xs font-semibold text-foreground"
              >
                Full Name
              </Label>
              <Input
                id="staffFullName"
                value={form.name}
                onChange={(e) => handleChange("name", e.target.value)}
                placeholder="Enter full name..."
                aria-invalid={!!errors.name}
                className="h-11 rounded-xl bg-background border-border/70 text-sm placeholder:text-muted-foreground/60"
              />
              {errors.name && (
                <p className="text-xs text-destructive">{errors.name}</p>
              )}
            </div>

            {/* Email & Phone Number Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label
                  htmlFor="staffEmail"
                  className="text-xs font-semibold text-foreground"
                >
                  Email
                </Label>
                <Input
                  id="staffEmail"
                  type="email"
                  value={form.email}
                  onChange={(e) => handleChange("email", e.target.value)}
                  placeholder="example@spa.com"
                  className="h-11 rounded-xl bg-background border-border/70 text-sm placeholder:text-muted-foreground/60"
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="staffPhone"
                  className="text-xs font-semibold text-foreground"
                >
                  Phone Number
                </Label>
                <Input
                  id="staffPhone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => handleChange("phone", e.target.value)}
                  placeholder="+1 234 567 890"
                  className="h-11 rounded-xl bg-background border-border/70 text-sm placeholder:text-muted-foreground/60"
                />
              </div>
            </div>

            {/* Designation & Specialization Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label
                  htmlFor="staffRole"
                  className="text-xs font-semibold text-foreground"
                >
                  Designation
                </Label>
                <Input
                  id="staffRole"
                  value={form.role}
                  onChange={(e) => handleChange("role", e.target.value)}
                  placeholder=""
                  className="h-11 rounded-xl bg-background border-border/70 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="staffDepartment"
                  className="text-xs font-semibold text-foreground"
                >
                  Specialization
                </Label>
                <Input
                  id="staffDepartment"
                  value={form.department}
                  onChange={(e) => handleChange("department", e.target.value)}
                  placeholder=""
                  className="h-11 rounded-xl bg-background border-border/70 text-sm"
                />
              </div>
            </div>

            {/* Initial Status Select Dropdown */}
            <div className="space-y-1.5">
              <Label
                htmlFor="staffStatus"
                className="text-xs font-semibold text-foreground"
              >
                Initial Status
              </Label>
              <div className="relative">
                <select
                  id="staffStatus"
                  value={form.status}
                  onChange={(e) =>
                    handleChange("status", e.target.value as StaffStatus)
                  }
                  className="h-11 w-full appearance-none rounded-xl border border-border/70 bg-background px-3.5 pr-10 text-sm text-foreground outline-none transition-colors focus:border-foreground/30 cursor-pointer"
                >
                  <option value="Available">Available</option>
                  <option value="Busy">Busy</option>
                  <option value="Off-duty">Off-duty</option>
                </select>
                <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </div>
              </div>
            </div>

            {serverError && (
              <p className="text-xs text-destructive font-medium">{serverError}</p>
            )}

            {/* Action Buttons matching screenshot */}
            <div className="grid grid-cols-2 gap-4 pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                className="h-11 w-full rounded-xl border-border/80 text-foreground hover:bg-muted font-medium cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-11 w-full rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-medium cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? "Saving..." : "Save Staff"}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

