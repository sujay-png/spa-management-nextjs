import { Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { TopService } from '@/models/types';
import { formatCurrencyINR } from '@/lib/formatters';

interface TopServicesProps {
  services: TopService[];
}

export function TopServices({ services }: TopServicesProps) {
  return (
    <Card className="rounded-xl border border-border bg-card p-6 shadow-xs">
      {/* Header */}
      <div className="flex items-center gap-2.5 pb-4 border-b border-border">
        <Sparkles className="h-5 w-5 text-primary" />
        <h2 className="text-[20px] font-heading font-semibold tracking-tight text-card-foreground">
          Top Services
        </h2>
      </div>

      {/* Services List */}
      <div className="space-y-6 pt-4">
        {services.map((service) => (
          <div key={service.id} className="space-y-2">
            {/* Top row: Name & Price */}
            <div className="flex items-center justify-between text-[16px]">
              <span className="font-semibold text-card-foreground">
                {service.name}
              </span>
              <span className="font-semibold text-card-foreground">
                {formatCurrencyINR(service.price)}
              </span>
            </div>

            {/* Progress Bar Track */}
            <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${Math.max(service.percentage || 0, 0)}%` }}
              />
            </div>

            {/* Bottom row: Bookings count & Revenue */}
            <div className="flex items-center justify-between text-[14px] text-muted-foreground">
              <span>{service.bookingsCount} bookings</span>
              <span>Revenue: {formatCurrencyINR(service.revenue)}</span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

