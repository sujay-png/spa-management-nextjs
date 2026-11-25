import { type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  highlight?: boolean;
  className?: string;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  highlight,
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        "group relative w-full rounded-xl border border-border bg-card p-6 cursor-pointer",
        "transition-all duration-300 ease-out overflow-hidden shadow-xs",
        "hover:border-foreground/30 hover:bg-muted/40 hover:shadow-md hover:scale-[1.01]",
        highlight && "border-foreground/40 bg-card",
        className
      )}
    >
      <div className="relative z-10 flex items-center gap-5">
        {/* Round Icon */}
        <div
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-foreground transition-colors duration-300",
            highlight ? "bg-primary text-primary-foreground" : "group-hover:bg-primary group-hover:text-primary-foreground"
          )}
        >
          <Icon className="h-5 w-5" />
        </div>

        {/* Label and Number */}
        <div className="flex flex-col min-w-0">
          <p className="text-[13px] font-semibold uppercase tracking-wider text-muted-foreground truncate transition-colors duration-300 group-hover:text-foreground">
            {label}
          </p>
          <p className="mt-0.5 text-[28px] sm:text-[30px] font-sans font-bold tabular-nums tracking-tight leading-tight text-foreground truncate">
            {value}
          </p>
        </div>
      </div>
    </div>
  );
}
