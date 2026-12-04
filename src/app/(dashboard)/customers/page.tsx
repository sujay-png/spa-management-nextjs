"use client";

import { useState, useMemo, useEffect } from "react";
import {
  Search,
  MoreVertical,
  Users,
  UserCheck,
  UserPlus,
  Trash2,
  Pencil,
  ChevronLeft,
  ChevronRight,
  X,
  Plus,
  Filter,
} from "lucide-react";
import { mockCustomerStats } from "@/data/dashboard";
import { Customer } from '@/models/types';
import { AddCustomerDialog } from './components/add-customer-dialog';
import { CustomerDetailsDialog } from './components/customer-details-dialog';
import { EditCustomerDialog } from './components/edit-customer-dialog';
import { StatCard } from "@/components/shared/stat-card";
import { formatCurrencyINR } from '@/lib/formatters';
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { customersService } from "./actions/customers-actions";
import { useErrorAlert } from "@/components/shared/error-alert-provider";

type StatusFilter = "All" | "Active" | "Inactive";

export default function CustomersPage() {
  const { showError, confirm } = useErrorAlert();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  // Load real customers from Supabase PostgreSQL database via customersService
  useEffect(() => {
    async function loadCustomers() {
      setIsLoading(true);
      try {
        const data = await customersService.getAll();
        setCustomers(data);
      } catch (err: any) {
        console.error("Failed to load customers:", err);
      } finally {
        setIsLoading(false);
      }
    }

    loadCustomers();
  }, []);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(4);

  // Filtering
  const filteredCustomers = useMemo(() => {
    return customers.filter((customer) => {
      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !query ||
        customer.name.toLowerCase().includes(query) ||
        customer.phone.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "All" || customer.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [customers, searchQuery, statusFilter]);

  // Pagination calculations
  const totalItems = filteredCustomers.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / rowsPerPage));
  const startIndex = (currentPage - 1) * rowsPerPage;
  const endIndex = startIndex + rowsPerPage;
  const paginatedCustomers = filteredCustomers.slice(startIndex, endIndex);

  // View Customer Details
  const handleViewCustomer = (customer: Customer) => {
    setSelectedCustomer(customer);
    setIsDetailsOpen(true);
  };

  // Open Edit Customer Modal
  const handleOpenEdit = (customer: Customer) => {
    setEditingCustomer(customer);
    setIsEditOpen(true);
  };

  // Update customer in UI state
  const handleUpdateCustomer = (updated: Customer) => {
    setCustomers((prev) =>
      prev.map((c) => (c.id === updated.id ? updated : c))
    );
  };

  // Add customer handler receives the real created record from Supabase
  const handleAddCustomer = (newCustomer: Customer) => {
    setCustomers((prev) => [newCustomer, ...prev]);
  };

  // Delete customer handler removes from Supabase PostgreSQL backend first
  const handleDeleteCustomer = async (id: string, name: string) => {
    if (!id) return;

    const confirmed = await confirm({
      title: "Delete customer",
      description: `Are you sure you want to delete customer "${name}"? This action cannot be undone.`,
    });
    if (!confirmed) return;

    // 1. Delete via customersService
    try {
      await customersService.delete(id);
      // 2. Remove from frontend UI state
      setCustomers((prev) => prev.filter((c) => c.id !== id));
    } catch (err: any) {
      showError("Failed to delete customer: " + err.message);
    }
  };

  // Dynamic counts for status pills
  const counts = useMemo(() => {
    return {
      all: customers.length,
      active: customers.filter((c) => c.status === "Active").length,
      inactive: customers.filter((c) => c.status === "Inactive").length,
    };
  }, [customers]);

  return (
    <div className="w-full space-y-6">
      {/* 1. Header with Page Title and Subtitle */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[32px] font-heading font-semibold tracking-tight text-foreground leading-tight">
            Customers
          </h1>
          <p className="mt-1 text-[16px] text-muted-foreground leading-normal">
            Manage your customer relationships, visits, and booking history
          </p>
        </div>
      </div>

      {/* 2. Stat Cards Row: full-width space-between layout */}
      <div className="flex flex-col sm:flex-row justify-between items-stretch gap-4 lg:gap-6 w-full">
        <StatCard
          label="Total Customers"
          value={counts.all}
          icon={Users}
          className="flex-1 sm:max-w-sm w-full"
        />
        <StatCard
          label="Active Members"
          value={counts.active}
          icon={UserCheck}
          className="flex-1  sm:max-w-sm w-full"
        />
        <StatCard
          label="New This Month"
          value={mockCustomerStats.newThisMonth}
          icon={UserPlus}
          className="flex-1 sm:max-w-sm w-full"
        />
      </div>

      {/* 3. Unified Customer Management Table Card */}
      <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
        {/* Clean Integrated Table Toolbar */}
        <div className="border-b border-border p-4 bg-card">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Left: Search Bar & Status Filters */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
              {/* Search input with leading icon and instant clear button */}
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search customer by name or phone..."
                  className="w-full h-10 rounded-xl border border-border bg-background pl-10 pr-9 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:border-foreground/30 focus:ring-1 focus:ring-ring"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setCurrentPage(1);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Status Filter Segmented Control */}
              <div className="inline-flex items-center rounded-xl bg-secondary/50 p-1 border border-border/60">
                {(["All", "Active", "Inactive"] as const).map((status) => {
                  const count =
                    status === "All"
                      ? counts.all
                      : status === "Active"
                        ? counts.active
                        : counts.inactive;

                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => {
                        setStatusFilter(status);
                        setCurrentPage(1);
                      }}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all cursor-pointer",
                        statusFilter === status
                          ? "bg-card text-foreground shadow-xs font-semibold"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <span>{status}</span>
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.2 text-[10px] tabular-nums",
                          statusFilter === status
                            ? "bg-secondary text-foreground font-semibold"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Reset filter shortcut */}
              {(searchQuery || statusFilter !== "All") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("All");
                    setCurrentPage(1);
                  }}
                  className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer self-start sm:self-center"
                >
                  Reset
                </button>
              )}
            </div>

            {/* Right: Add Customer Button directly in Toolbar */}
            <div className="flex items-center justify-end">
              <AddCustomerDialog onSubmit={handleAddCustomer} />
            </div>
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="border-b border-border bg-muted/20">
                <th className="px-6 py-4 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase whitespace-nowrap">
                  Customer
                </th>
                <th className="px-6 py-4 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase whitespace-nowrap">
                  Phone
                </th>
                <th className="px-6 py-4 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase whitespace-nowrap text-center">
                  Total Bookings
                </th>
                <th className="px-6 py-4 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase whitespace-nowrap text-center">
                  Total Spent
                </th>
                <th className="px-6 py-4 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase whitespace-nowrap">
                  Last Visit
                </th>
                <th className="px-6 py-4 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase whitespace-nowrap">
                  Status
                </th>
                <th className="px-6 py-4 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase whitespace-nowrap text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-16 text-center text-sm font-medium text-muted-foreground"
                  >
                    Loading customers from database...
                  </td>
                </tr>
              ) : paginatedCustomers.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-16 text-center text-sm font-medium text-muted-foreground"
                  >
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Users className="h-8 w-8 text-muted-foreground/40" />
                      <p className="font-semibold text-foreground">
                        No customers found
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {searchQuery || statusFilter !== "All"
                          ? "Try adjusting your search query or filter"
                          : "Add your first customer to get started"}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedCustomers.map((customer) => (
                  <tr
                    key={customer.id}
                    className="group transition-colors duration-150 hover:bg-muted/30"
                  >
                    {/* Customer: Clickable Avatar & Name */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleViewCustomer(customer)}
                        className="group/name flex items-center gap-3 text-left cursor-pointer focus-visible:outline-none"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary font-bold text-sm text-foreground uppercase group-hover/name:bg-primary group-hover/name:text-primary-foreground transition-colors duration-200 shadow-2xs">
                          {customer.name.charAt(0)}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-semibold text-foreground capitalize group-hover/name:text-primary group-hover/name:underline transition-colors">
                            {customer.name}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            #CUST-{String(customer.id).length > 8 ? String(customer.id).slice(0, 6).toUpperCase() : String(customer.id).padStart(4, "0")}
                          </span>
                        </div>
                      </button>
                    </td>

                    {/* Phone */}
                    <td className="px-6 py-4 text-sm text-muted-foreground whitespace-nowrap font-medium">
                      {customer.phone && customer.phone !== "-" ? (
                        customer.phone
                      ) : (
                        <span className="text-muted-foreground/50">—</span>
                      )}
                    </td>

                    {/* Total Bookings */}
                    <td className="px-6 py-4 text-sm text-center font-bold text-foreground whitespace-nowrap tabular-nums">
                      {customer.totalBookings}
                    </td>

                    {/* Total Spent (Center-aligned, tabular-nums) */}
                    <td className="px-6 py-4 text-sm font-bold text-foreground whitespace-nowrap text-center tabular-nums">
                      {formatCurrencyINR(customer.totalSpent)}
                    </td>

                    {/* Last Visit */}
                    <td className="px-6 py-4 text-sm text-muted-foreground whitespace-nowrap">
                      {customer.lastVisit || "—"}
                    </td>

                    {/* Clean Status Badge */}
                    <td className="px-6 py-4 whitespace-nowrap">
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
                        {customer.status}
                      </span>
                    </td>

                    {/* Accessible Actions Menu */}
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            aria-label={"Open actions for " + customer.name}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                          >
                            <MoreVertical className="h-4 w-4" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="w-44 rounded-xl p-1.5 font-sans bg-card border border-border shadow-md"
                        >
                          <DropdownMenuItem
                            onClick={() => handleOpenEdit(customer)}
                            className="cursor-pointer gap-2.5 rounded-lg py-2 text-xs font-medium text-foreground hover:bg-accent"
                          >
                            <Pencil className="h-4 w-4 text-muted-foreground" />
                            Edit Customer
                          </DropdownMenuItem>
                          <DropdownMenuSeparator className="my-1 bg-border" />
                          <DropdownMenuItem
                            onClick={() => handleDeleteCustomer(customer.id, customer.name)}
                            className="cursor-pointer gap-2.5 rounded-lg py-2 text-xs font-medium text-destructive hover:bg-destructive/10 focus:bg-destructive/10 focus:text-destructive"
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                            Delete Customer
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Enhanced Pagination Footer */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-border px-6 py-4 text-xs text-muted-foreground bg-card">
          {/* Entries count & Rows per page */}
          <div className="flex flex-wrap items-center gap-4">
            <span>
              Showing{" "}
              <strong className="font-semibold text-foreground">
                {totalItems === 0 ? 0 : startIndex + 1}
              </strong>{" "}
              to{" "}
              <strong className="font-semibold text-foreground">
                {Math.min(endIndex, totalItems)}
              </strong>{" "}
              of{" "}
              <strong className="font-semibold text-foreground">
                {totalItems}
              </strong>{" "}
              customers
            </span>

            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Rows per page:</span>
              <select
                value={rowsPerPage}
                onChange={(e) => {
                  setRowsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground outline-none focus:border-foreground/30 cursor-pointer"
              >
                <option value={4}>4</option>
                <option value={8}>8</option>
                <option value={12}>12</option>
                <option value={20}>20</option>
              </select>
            </div>
          </div>

          {/* Page navigation buttons */}
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              disabled={currentPage === 1}
              className="inline-flex items-center gap-1 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Previous</span>
            </button>

            <span className="px-2 text-xs font-semibold text-foreground">
              Page {currentPage} of {totalPages}
            </span>

            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              disabled={currentPage === totalPages || totalPages === 0}
              className="inline-flex items-center gap-1 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Customer Details Modal (Interactive on customer click) */}
      <CustomerDetailsDialog
        customer={selectedCustomer}
        open={isDetailsOpen}
        onOpenChange={setIsDetailsOpen}
      />

      {/* Edit Customer Modal (Full CRUD support) */}
      <EditCustomerDialog
        customer={editingCustomer}
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        onUpdateCustomer={handleUpdateCustomer}
      />
    </div>
  );
}
