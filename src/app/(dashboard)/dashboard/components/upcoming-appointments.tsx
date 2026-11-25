import Link from "next/link";
import { Calendar } from "lucide-react";
import { Card } from "@/components/ui/card";
import { HoverBorderGradient } from "@/components/ui/hover-border-gradient";
import { StatusPill } from "@/components/shared/status-pill";
import { Booking } from '@/models/types';

interface UpcomingAppointmentsProps {
  appointments: Booking[];
}

export function UpcomingAppointments({
  appointments,
}: UpcomingAppointmentsProps) {
  return (
    <Card className="rounded-xl border border-border bg-card p-6 shadow-xs">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-border">
        <div className="flex items-center gap-2.5">
          <Calendar className="h-5 w-5 text-primary" />
          <h2 className="text-[20px] font-heading font-semibold tracking-tight text-card-foreground">
            Upcoming Appointments
          </h2>
        </div>
        <Link href="/bookings">
          <HoverBorderGradient
            as="div"
            containerClassName="rounded-lg"
            className="flex items-center bg-card px-3 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground"
          >
            View all
          </HoverBorderGradient>
        </Link>
      </div>

      {/* Appointment Rows */}
      <div className="divide-y divide-border">
        {appointments.map((appointment) => (
          <div
            key={appointment.id}
            className="flex items-center justify-between py-3.5 first:pt-4 last:pb-0"
          >
            {/* Left: Avatar + Name & Subtitle */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold text-primary uppercase">
                {appointment.customerName.charAt(0)}
              </div>
              <div className="flex flex-col truncate">
                <span className="text-[16px] font-semibold text-card-foreground truncate leading-snug">
                  {appointment.customerName}
                </span>
                <span className="text-[14px] text-muted-foreground truncate leading-normal">
                  {appointment.service} · {appointment.therapist}
                </span>
              </div>
            </div>

            {/* Right: Time + Status Pill */}
            <div className="flex items-center gap-3 shrink-0 ml-3">
              <span className="text-[14px] text-muted-foreground whitespace-nowrap">
                {appointment.time}
              </span>
              <StatusPill status={appointment.status} className="text-[13px]" />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

