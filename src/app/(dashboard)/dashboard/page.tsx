"use client";

import { useCallback, useEffect, useState } from "react";
import { IndianRupee, Wallet, Calendar, Users, Plus } from "lucide-react";
import { StatCard } from "@/components/shared/stat-card";
import { UpcomingAppointments } from "./components/upcoming-appointments";
import { TopServices } from "./components/top-services";
import { PaymentsOverview } from "./components/payments-overview";
import { dashboardService, DashboardOverviewData } from "./actions/dashboard-actions";
import { AddServiceDialog } from "../services/components/add-service-dialog";
import { Button } from "@/components/ui/button";
import { Booking, TopService } from "@/models/types";
import { formatCurrencyINR } from "@/lib/formatters";

export default function DashboardPage() {
  const [data, setData] = useState<DashboardOverviewData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddServiceOpen, setIsAddServiceOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await dashboardService.getDashboardData();
      setData(result);
    } catch (err: any) {
      console.error("Failed to load dashboard data:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const stats = data?.stats ?? {
    collectedToday: 0,
    monthCollection: 0,
    totalRevenue: 0,
    todaysBookings: 0,
    totalCustomers: 0,
  };

  const upcomingAppointments: Booking[] = data?.upcomingAppointments ?? [];
  const topServices: TopService[] = data?.topServices ?? [];

  return (
    <div className="w-full space-y-8">
      {/* 1. Page Header matching Flutter */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-heading font-semibold tracking-tight text-foreground leading-tight">
            Welcome back, {data?.userName || "Spa Management"}
          </h1>
          <p className="mt-1 text-[15px] sm:text-[16px] text-muted-foreground leading-normal">
            Heres whats happening with your spa today
          </p>
        </div>
        <Button
          type="button"
          onClick={() => setIsAddServiceOpen(true)}
          className="inline-flex items-center gap-2 self-start sm:self-auto cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Service
        </Button>
      </div>

      {/* 2. Responsive 4-Column Stat Card Row: Full-width space-between */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 w-full">
        <StatCard
          label="Collected Today"
          value={isLoading ? "..." : formatCurrencyINR(stats.collectedToday)}
          icon={IndianRupee}
          highlight
        />
        <StatCard
          label="This Month"
          value={isLoading ? "..." : formatCurrencyINR(stats.monthCollection)}
          icon={Wallet}
        />
        <StatCard
          label="Today's Bookings"
          value={isLoading ? "..." : stats.todaysBookings}
          icon={Calendar}
        />
        <StatCard
          label="Total Customers"
          value={isLoading ? "..." : stats.totalCustomers}
          icon={Users}
        />
      </div>

      {/* 3. Middle Section: Upcoming Appointments (flex 3) on Left, Top Services (flex 2) on Right */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Left column: Upcoming Appointments (3/5) */}
        <div className="lg:col-span-3">
          <UpcomingAppointments appointments={upcomingAppointments} />
        </div>

        {/* Right column: Top Services (2/5) */}
        <div className="lg:col-span-2">
          <TopServices services={topServices} />
        </div>
      </div>

      {/* 4. Bottom Section: Payments Overview (Pending Payments, Diagnostic Issues, 7-Day Trend, Method Split) */}
      {data?.paymentsOverview && (
        <PaymentsOverview data={data.paymentsOverview} />
      )}

      <AddServiceDialog
        open={isAddServiceOpen}
        onOpenChange={setIsAddServiceOpen}
        onAddService={() => {
          loadDashboard();
        }}
      />
    </div>
  );
}
