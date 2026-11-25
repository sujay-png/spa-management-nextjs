"use client";

import { ShoppingBag, X, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SelectedService } from '@/models/types';
import { formatCurrencyINR } from '@/lib/formatters';

interface ServiceSelectionSidebarProps {
    selectedServices: SelectedService[];
    onRemoveService: (serviceId: string, duration: number) => void;
    onClearAll: () => void;
    onBookSelected?: () => void;
}

export function ServiceSelectionSidebar({
    selectedServices,
    onRemoveService,
    onClearAll,
    onBookSelected,
}: ServiceSelectionSidebarProps) {
    const totalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0);
    const totalDuration = selectedServices.reduce((sum, s) => sum + s.duration, 0);

    return (
        <div className="rounded-2xl border border-border bg-card p-6 shadow-xs">
            {/* Header with Purple Bag Icon */}
            <div className="flex items-center justify-between pb-4 border-b border-border">
                <div className="flex items-center gap-2.5">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-50 text-purple-700 border border-purple-200/60">
                        <ShoppingBag className="h-4 w-4" />
                    </div>
                    <h2 className="text-base font-semibold text-foreground">Your Selection</h2>
                </div>
                {selectedServices.length > 0 && (
                    <button
                        onClick={onClearAll}
                        className="text-xs text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
                    >
                        Clear all
                    </button>
                )}
            </div>

            {/* Body: Empty State OR Selected Items List */}
            {selectedServices.length === 0 ? (
                <div className="py-10 text-center">
                    <p className="text-sm font-medium text-muted-foreground">
                        No services selected yet
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground/80">
                        Click on services to add them
                    </p>
                </div>
            ) : (
                <div className="mt-4 space-y-4">
                    <ul className="divide-y divide-border/60">
                        {selectedServices.map((item) => (
                            <li
                                key={`${item.serviceId}-${item.duration}`}
                                className="py-3 flex items-start justify-between gap-3 text-sm"
                            >
                                <div>
                                    <p className="font-semibold text-foreground text-xs uppercase tracking-wide">
                                        {item.serviceName}
                                    </p>
                                    <p className="flex items-center gap-1.5 mt-0.5 text-xs text-muted-foreground">
                                        <Clock className="h-3 w-3" />
                                        <span>{item.duration} min</span>
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="font-bold text-sm text-foreground">
                                        {formatCurrencyINR(item.price)}
                                    </span>
                                    <button
                                        onClick={() => onRemoveService(item.serviceId, item.duration)}
                                        className="p-1 text-muted-foreground hover:text-destructive rounded-md transition-colors cursor-pointer"
                                        aria-label={`Remove ${item.serviceName}`}
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>

                    {/* Running Totals & Checkout Button */}
                    <div className="pt-4 border-t border-border space-y-3">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>Total Duration:</span>
                            <span className="font-medium text-foreground">{totalDuration} min</span>
                        </div>
                        <div className="flex items-center justify-between text-sm font-semibold">
                            <span className="text-foreground">Total Amount:</span>
                            <span className="text-base font-bold text-foreground">
                                {formatCurrencyINR(totalPrice)}
                            </span>
                        </div>

                        <Button
                            onClick={onBookSelected}
                            className="w-full rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 mt-2 cursor-pointer"
                        >
                            Book Selected ({selectedServices.length})
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}