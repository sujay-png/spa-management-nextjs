import Link from "next/link";
import {
  Receipt,
  Sparkles,
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { PaymentsOverviewData } from "../actions/dashboard-actions";
import { formatCurrencyINR } from "@/lib/formatters";

interface PaymentsOverviewProps {
  data: PaymentsOverviewData;
}

function timeAgo(dateString: string): string {
  const diff = Date.now() - new Date(dateString).getTime();
  const mins = Math.floor(diff / (1000 * 60));
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function PaymentsOverview({ data }: PaymentsOverviewProps) {
  const maxDayAmount = Math.max(
    ...data.last7Days.map((d) => d.amount),
    1
  );

  const methodTotal = data.monthByMethod.total;
  const upiPercent = methodTotal > 0 ? Math.round((data.monthByMethod.upi / methodTotal) * 100) : 0;
  const cashPercent = methodTotal > 0 ? Math.round((data.monthByMethod.cash / methodTotal) * 100) : 0;
  const cardPercent = methodTotal > 0 ? Math.round((data.monthByMethod.card / methodTotal) * 100) : 0;

  return (
    <div className="space-y-6 pt-2">
      {/* Row 1: Pending Payments (3/5) & Payment Issues (2/5) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Left: Pending Payments */}
        <Card className="lg:col-span-3 rounded-xl border border-border bg-card p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <div className="flex items-center gap-2.5">
                <Receipt className="h-5 w-5 text-primary" />
                <h2 className="text-[20px] font-heading font-semibold tracking-tight text-card-foreground">
                  Pending payments
                </h2>
              </div>
              <Link
                href="/payments"
                className="text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {data.unpaidInvoices.length === 0 && data.uncollectedBookings.length === 0 ? (
              <div className="flex items-center gap-3 py-10 text-muted-foreground">
                <CheckCircle className="h-5 w-5 text-emerald-600" />
                <span className="text-[15px]">All caught up — nothing pending</span>
              </div>
            ) : (
              <div className="pt-4 space-y-4">
                {/* Hero Total Pending Amount */}
                <div className="flex items-baseline gap-3">
                  <span className="text-2xl font-bold text-card-foreground">
                    {formatCurrencyINR(data.unpaidTotal)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {data.unpaidInvoices.length} unpaid invoices ·{" "}
                    {data.uncollectedBookings.length} not billed
                  </span>
                </div>

                {/* Pending Items List */}
                <div className="max-h-[300px] overflow-y-auto space-y-2.5 pr-1">
                  {/* Unpaid Invoices */}
                  {data.unpaidInvoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="flex items-center justify-between p-3 rounded-lg border border-border bg-secondary/30 hover:bg-secondary/50 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Receipt className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <div className="truncate">
                          <p className="text-sm font-semibold text-card-foreground truncate">
                            {inv.customerName || "Walk-in Customer"}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {inv.invoiceNumber} · {timeAgo(inv.createdAt)} · QR shown, not paid
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 ml-2">
                        <span className="text-sm font-bold text-card-foreground">
                          {formatCurrencyINR(inv.total)}
                        </span>
                        <Link
                          href="/payments"
                          className="px-2.5 py-1 text-xs font-semibold rounded border border-border hover:bg-background transition-colors"
                        >
                          Collect
                        </Link>
                      </div>
                    </div>
                  ))}

                  {/* Uncollected Completed Bookings */}
                  {data.uncollectedBookings.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between p-3 rounded-lg border border-border bg-secondary/30 hover:bg-secondary/50 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Sparkles className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <div className="truncate">
                          <p className="text-sm font-semibold text-card-foreground truncate">
                            {b.customerName}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {b.serviceName} · completed, not billed
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 ml-2">
                        <span className="text-sm font-bold text-card-foreground">
                          {formatCurrencyINR(b.amount)}
                        </span>
                        <Link
                          href="/payments"
                          className="px-2.5 py-1 text-xs font-semibold rounded bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
                        >
                          Bill
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* Right: Payment Issues Diagnostic */}
        <Card className="lg:col-span-2 rounded-xl border border-border bg-card p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="pb-4 border-b border-border">
              <h2 className="text-[20px] font-heading font-semibold tracking-tight text-card-foreground">
                Payment issues
              </h2>
            </div>

            {data.issues.length === 0 ? (
              <div className="flex items-center gap-3 py-10 text-muted-foreground">
                <CheckCircle className="h-5 w-5 text-emerald-600" />
                <span className="text-[15px]">No payment issues</span>
              </div>
            ) : (
              <div className="pt-4 space-y-3">
                {data.issues.map((issue) => (
                  <div
                    key={issue.id}
                    className="p-3 rounded-lg border border-border bg-secondary/40 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      {issue.level === "error" ? (
                        <AlertCircle className="h-4 w-4 shrink-0 text-red-500 mt-0.5" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500 mt-0.5" />
                      )}
                      <div>
                        <p className="text-sm font-semibold text-card-foreground leading-snug">
                          {issue.title}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {issue.subtitle}
                        </p>
                      </div>
                    </div>
                    {issue.actionLabel && issue.actionHref && (
                      <Link
                        href={issue.actionHref}
                        className="text-xs font-semibold text-primary underline shrink-0 hover:opacity-80"
                      >
                        {issue.actionLabel}
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Row 2: Collections — Last 7 Days (3/5) & This Month by Method (2/5) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Left: 7-Day Chart */}
        <Card className="lg:col-span-3 rounded-xl border border-border bg-card p-6 shadow-xs">
          <div className="flex items-center justify-between pb-4 border-b border-border">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              <h2 className="text-[20px] font-heading font-semibold tracking-tight text-card-foreground">
                Collections — last 7 days
              </h2>
            </div>
            <span className="text-base font-bold text-card-foreground">
              {formatCurrencyINR(data.last7DaysTotal)}
            </span>
          </div>

          {/* Bar Chart Container */}
          <div className="pt-6 h-56 flex items-end justify-between gap-3 sm:gap-6 px-2">
            {data.last7Days.map((day) => {
              const heightPercent =
                maxDayAmount > 0
                  ? Math.max(8, Math.round((day.amount / maxDayAmount) * 100))
                  : 8;

              return (
                <div
                  key={day.date}
                  className="flex-1 flex flex-col items-center justify-end h-full gap-2 group"
                  title={`${day.dayName} (${day.date}): ${formatCurrencyINR(day.amount)} · ${day.count} payments`}
                >
                  <span className="text-[11px] text-muted-foreground font-medium opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    {day.amount > 0 ? `₹${(day.amount / 1000).toFixed(0)}k` : ""}
                  </span>
                  <div className="w-full bg-secondary rounded-t-md overflow-hidden flex items-end h-36">
                    <div
                      className={`w-full rounded-t-md transition-all duration-500 ${
                        day.isToday ? "bg-primary" : "bg-primary/50"
                      }`}
                      style={{ height: `${heightPercent}%` }}
                    />
                  </div>
                  <span
                    className={`text-xs ${
                      day.isToday
                        ? "font-bold text-foreground"
                        : "text-muted-foreground font-medium"
                    }`}
                  >
                    {day.dayName}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Right: Method Split */}
        <Card className="lg:col-span-2 rounded-xl border border-border bg-card p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="pb-4 border-b border-border">
              <h2 className="text-[20px] font-heading font-semibold tracking-tight text-card-foreground">
                This month by method
              </h2>
            </div>

            <div className="pt-6 space-y-6">
              {/* Horizontal Distribution Progress Bar */}
              <div className="h-3 w-full rounded-full bg-secondary flex overflow-hidden">
                {upiPercent > 0 && (
                  <div
                    className="bg-primary h-full transition-all"
                    style={{ width: `${upiPercent}%` }}
                    title={`UPI: ${upiPercent}%`}
                  />
                )}
                {cashPercent > 0 && (
                  <div
                    className="bg-muted-foreground h-full transition-all"
                    style={{ width: `${cashPercent}%` }}
                    title={`Cash: ${cashPercent}%`}
                  />
                )}
                {cardPercent > 0 && (
                  <div
                    className="bg-foreground/40 h-full transition-all"
                    style={{ width: `${cardPercent}%` }}
                    title={`Card: ${cardPercent}%`}
                  />
                )}
              </div>

              {/* Legend & Amounts */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded bg-primary shrink-0" />
                    <span className="font-medium text-card-foreground">UPI</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-muted-foreground">{upiPercent}%</span>
                    <span className="font-semibold text-card-foreground min-w-[70px] text-right">
                      {formatCurrencyINR(data.monthByMethod.upi)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded bg-muted-foreground shrink-0" />
                    <span className="font-medium text-card-foreground">Cash</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-muted-foreground">{cashPercent}%</span>
                    <span className="font-semibold text-card-foreground min-w-[70px] text-right">
                      {formatCurrencyINR(data.monthByMethod.cash)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded bg-foreground/40 shrink-0" />
                    <span className="font-medium text-card-foreground">Card</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-muted-foreground">{cardPercent}%</span>
                    <span className="font-semibold text-card-foreground min-w-[70px] text-right">
                      {formatCurrencyINR(data.monthByMethod.card)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
