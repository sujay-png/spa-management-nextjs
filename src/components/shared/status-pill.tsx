import { Badge } from "@/components/ui/badge";
import { BookingStatus } from '@/models/types';
import { cn } from "cn";

interface StatusPillProps {
  status: BookingStatus;
  className?: string;
}

export function StatusPill({ status, className }: StatusPillProps) {
  const statusStyles: Record<BookingStatus, string> = {
    Pending:
      "bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/50",
    Confirmed:
      "bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/50",
    Completed:
      "bg-emerald-900 text-emerald-100 border-emerald-800 hover:bg-emerald-900 dark:bg-emerald-800 dark:text-white",
    Cancelled:
      "bg-red-100 text-red-800 border-red-200 hover:bg-red-100 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800/50",
  };

  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-md px-2.5 py-0.5 text-xs font-medium border shadow-none",
        statusStyles[status] || statusStyles.Pending,
        className
      )}
    >
      {status}
    </Badge>
  );
}

