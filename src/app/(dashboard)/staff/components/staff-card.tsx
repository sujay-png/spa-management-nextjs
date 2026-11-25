"use client";

import { Mail, Phone, MoreVertical, Pencil, Trash2 } from "lucide-react";
import { StaffMember } from '@/models/types';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface StaffCardProps {
  staff: StaffMember;
  onEditStaff?: (staff: StaffMember) => void;
  onDeleteStaff?: (staffId: string, staffName: string) => void;
}

export function StaffCard({ staff, onEditStaff, onDeleteStaff }: StaffCardProps) {
  // Avatar initial letter
  const initial = staff.name.charAt(0).toUpperCase();

  // Status badge color mapping matching luxury spa theme
  const getStatusBadge = (status: StaffMember["status"]) => {
    switch (status) {
      case "Available":
        return "bg-emerald-50 text-emerald-700 border-emerald-200/80";
      case "Busy":
        return "bg-rose-50 text-rose-600 border-rose-200/80";
      case "Off-duty":
        return "bg-secondary text-muted-foreground border-border";
    }
  };

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-6 shadow-xs transition-all duration-200 hover:shadow-sm">
      <div>
        {/* Top Header: 3-Dot More Menu with Edit and Delete */}
        <div className="flex items-center justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                aria-label="Staff options"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-36 rounded-xl p-1 shadow-md">
              <DropdownMenuItem
                onClick={() => onEditStaff && onEditStaff(staff)}
                className="flex items-center gap-2 text-xs font-medium cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Edit Staff</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => onDeleteStaff && onDeleteStaff(staff.id, staff.name)}
                className="flex items-center gap-2 text-xs font-medium text-destructive focus:text-destructive cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5 text-destructive" />
                <span>Delete</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Centered Avatar and Name/Role matching screenshot */}
        <div className="flex flex-col items-center text-center -mt-2">
          {/* Circular Avatar */}
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-secondary text-xl font-bold font-heading text-foreground shadow-2xs">
            {initial}
          </div>

          {/* Name */}
          <h3 className="mt-3 text-lg font-heading font-medium tracking-tight text-foreground lowercase">
            {staff.name}
          </h3>

          {/* Role and Department */}
          <p className="mt-0.5 text-xs font-semibold text-foreground capitalize">
            {staff.role}
          </p>
          <p className="text-xs text-muted-foreground lowercase">
            {staff.department}
          </p>
        </div>

        {/* Contact Pill Boxes matching screenshot */}
        <div className="mt-6 space-y-2">
          {/* Email Box */}
          <div className="flex items-center gap-2.5 rounded-xl bg-secondary/40 px-3.5 py-2.5 text-xs text-muted-foreground border border-border/40">
            <Mail className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate">{staff.email}</span>
          </div>

          {/* Phone Box */}
          <div className="flex items-center gap-2.5 rounded-xl bg-secondary/40 px-3.5 py-2.5 text-xs text-muted-foreground border border-border/40">
            <Phone className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate">{staff.phone}</span>
          </div>
        </div>
      </div>

      {/* Footer: Status badge & Appointments count */}
      <div className="mt-6 pt-4 border-t border-border flex items-center justify-between">
        {/* Status Badge */}
        <span
          className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${getStatusBadge(
            staff.status
          )}`}
        >
          {staff.status}
        </span>

        {/* Appointments Count */}
        <div className="text-right">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Appointments
          </p>
          <p className="text-sm font-bold font-sans text-foreground">
            {staff.appointmentsCount}
          </p>
        </div>
      </div>
    </div>
  );
}

