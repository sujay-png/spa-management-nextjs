"use client";

import { useState, useEffect } from "react";
import { StaffMember, StaffStatus } from '@/models/types';
import { StaffCard } from './components/staff-card';
import { AddStaffDialog } from './components/add-staff-dialog';
import { EditStaffDialog } from './components/edit-staff-dialog';
import { staffService } from "./actions/staff-actions";
import { useErrorAlert } from "@/components/shared/error-alert-provider";

export default function StaffPage() {
  const { showError, confirm } = useErrorAlert();
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  // Load staff records from Supabase on mount
  useEffect(() => {
    async function loadStaff() {
      setIsLoading(true);
      try {
        const data = await staffService.getAll();
        setStaffList(data);
      } catch (err: any) {
        console.error("Failed to load staff:", err);
      } finally {
        setIsLoading(false);
      }
    }

    loadStaff();
  }, []);

  const handleAddStaff = (newStaff: StaffMember) => {
    setStaffList((prev) => [newStaff, ...prev]);
  };

  const handleOpenEdit = (staff: StaffMember) => {
    setEditingStaff(staff);
    setIsEditOpen(true);
  };

  const handleUpdateStaff = (updated: StaffMember) => {
    setStaffList((prev) =>
      prev.map((s) => (s.id === updated.id ? updated : s))
    );
  };

  const handleDeleteStaff = async (staffId: string, staffName: string) => {
    // 1. Guard against missing ID
    if (!staffId) return;

    // 2. User confirmation dialog
    const confirmed = await confirm({
      title: "Delete staff member",
      description: `Are you sure you want to delete "${staffName}"? This action cannot be undone.`,
    });
    if (!confirmed) return;

    // 3. Delete from Supabase PostgreSQL backend via staffService
    try {
      await staffService.delete(staffId);
      // 4. Update UI state only after database confirms deletion
      setStaffList((prev) => prev.filter((s) => s.id !== staffId));
    } catch (err: any) {
      showError("Failed to delete staff member: " + err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header: Title, Subtitle, and Add Staff Dialog Trigger */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[32px] font-heading font-semibold tracking-tight text-foreground leading-tight">
            Staff Members
          </h1>
          <p className="mt-1 text-[16px] text-muted-foreground leading-normal">
            Manage your team members, schedules, and performance
          </p>
        </div>

        {/* The Add Staff Popup Trigger */}
        <AddStaffDialog onAddStaff={handleAddStaff} />
      </div>

      {/* 2. Responsive Staff Cards Grid */}
      {isLoading ? (
        <div className="py-16 text-center text-sm text-muted-foreground">
          Loading team members...
        </div>
      ) : staffList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/80 p-12 text-center">
          <p className="text-base font-medium text-foreground">No staff members found</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Click &quot;Add Staff&quot; above to add your first team member.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {staffList.map((staff) => (
            <StaffCard
              key={staff.id}
              staff={staff}
              onEditStaff={handleOpenEdit}
              onDeleteStaff={handleDeleteStaff}
            />
          ))}
        </div>
      )}

      {/* 3. Edit Staff Modal */}
      <EditStaffDialog
        staff={editingStaff}
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        onUpdateStaff={handleUpdateStaff}
      />
    </div>
  );
}
