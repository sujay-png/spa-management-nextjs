"use client";

import { useState, useEffect } from "react";
import { X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StaffMember, StaffStatus } from "@/models/types";
import { staffService } from "../actions/staff-actions";

interface EditStaffDialogProps {
  staff: StaffMember | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdateStaff: (updated: StaffMember) => void;
}

export function EditStaffDialog({
  staff,
  open,
  onOpenChange,
  onUpdateStaff,
}: EditStaffDialogProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("");
  const [department, setDepartment] = useState("");
  const [status, setStatus] = useState<StaffStatus>("Available");
  const [errors, setErrors] = useState<{ name?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  // Sync inputs with selected staff member
  useEffect(() => {
    if (staff) {
      setName(staff.name);
      setEmail(staff.email);
      setPhone(staff.phone);
      setRole(staff.role);
      setDepartment(staff.department);
      setStatus(staff.status);
      setErrors({});
      setServerError(null);
    }
  }, [staff]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    // Guard: Prevent updating if no staff id is present
    if (!staff?.id) {
      setServerError("Invalid staff ID.");
      return;
    }

    if (!name.trim()) {
      setErrors({ name: "Full name is required" });
      return;
    }

    setIsSubmitting(true);

    try {
      const updated = await staffService.update(staff.id, {
        name: name,
        role: role,
        department: department,
        email: email,
        phone: phone,
        status: status,
      });

      onUpdateStaff({
        ...updated,
        appointmentsCount: updated.appointmentsCount ?? staff.appointmentsCount ?? 0,
      });

      onOpenChange(false);
    } catch (err: any) {
      setServerError(err.message || "Failed to update staff member");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="w-[95vw] max-w-[560px] sm:max-w-[560px] gap-0 overflow-hidden rounded-2xl border border-border bg-card p-0 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between bg-primary px-6 py-4 text-primary-foreground">
          <DialogTitle className="text-lg font-semibold tracking-tight text-white">
            Edit Staff Member
          </DialogTitle>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-md p-1 text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} noValidate>
          <div className="space-y-4 p-6 font-sans">
            {/* Full Name */}
            <div className="space-y-1.5">
              <Label
                htmlFor="editStaffFullName"
                className="text-xs font-semibold text-foreground"
              >
                Full Name
              </Label>
              <Input
                id="editStaffFullName"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors({});
                }}
                placeholder="Enter full name..."
                aria-invalid={!!errors.name}
                className="h-11 rounded-xl bg-background border-border/70 text-sm"
              />
              {errors.name && (
                <p className="text-xs text-destructive">{errors.name}</p>
              )}
            </div>

            {/* Email & Phone Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label
                  htmlFor="editStaffEmail"
                  className="text-xs font-semibold text-foreground"
                >
                  Email
                </Label>
                <Input
                  id="editStaffEmail"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@spa.com"
                  className="h-11 rounded-xl bg-background border-border/70 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="editStaffPhone"
                  className="text-xs font-semibold text-foreground"
                >
                  Phone Number
                </Label>
                <Input
                  id="editStaffPhone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 234 567 890"
                  className="h-11 rounded-xl bg-background border-border/70 text-sm"
                />
              </div>
            </div>

            {/* Designation & Specialization Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label
                  htmlFor="editStaffRole"
                  className="text-xs font-semibold text-foreground"
                >
                  Designation
                </Label>
                <Input
                  id="editStaffRole"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g. Massage Therapist"
                  className="h-11 rounded-xl bg-background border-border/70 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="editStaffDepartment"
                  className="text-xs font-semibold text-foreground"
                >
                  Specialization
                </Label>
                <Input
                  id="editStaffDepartment"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g. Aromatherapy"
                  className="h-11 rounded-xl bg-background border-border/70 text-sm"
                />
              </div>
            </div>

            {/* Status Select */}
            <div className="space-y-1.5">
              <Label
                htmlFor="editStaffStatus"
                className="text-xs font-semibold text-foreground"
              >
                Status
              </Label>
              <div className="relative">
                <select
                  id="editStaffStatus"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as StaffStatus)}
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

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-4 pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="h-11 w-full rounded-xl border-border/80 text-foreground hover:bg-muted font-medium cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-11 w-full rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-medium cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? "Updating..." : "Update Staff"}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

