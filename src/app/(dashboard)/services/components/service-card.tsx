"use client";

import { Clock, MoreVertical, Pencil, Trash2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { ServiceItem, SelectedService } from '@/models/types';
import { formatCurrencyINR } from '@/lib/formatters';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ServiceCardProps {
    service: ServiceItem;
    selectedServices: SelectedService[];
    onToggleOption: (serviceId: string, serviceName: string, duration: number, price: number) => void;
    onEditService?: (service: ServiceItem) => void;
    onDeleteService?: (serviceId: string, serviceName: string) => void;
}

export function ServiceCard({
    service,
    selectedServices,
    onToggleOption,
    onEditService,
    onDeleteService,
}: ServiceCardProps) {
    const isOptionSelected = (duration: number, price: number) => {
        return selectedServices.some(
            (s) => s.serviceId === service.id && s.duration === duration && s.price === price
        );
    };

    return (
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs transition-all duration-200 hover:shadow-sm">
            {/* Card Header: Title + Action buttons matching screenshot */}
            <div className="flex items-start justify-between">
                <h3 className="text-sm font-bold tracking-wide text-foreground uppercase">
                    {service.name}
                </h3>

                <div className="flex items-center gap-1">
                    {/* Quick Edit Pencil Button */}
                    <button
                        type="button"
                        onClick={() => onEditService && onEditService(service)}
                        title="Edit Service"
                        aria-label="Edit Service"
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary/80 text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
                    >
                        <Pencil className="h-3.5 w-3.5" />
                    </button>

                    {/* 3-Dot Dropdown Menu */}
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <button
                                type="button"
                                aria-label="Open menu"
                                className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                            >
                                <MoreVertical className="h-4 w-4" />
                            </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-36 rounded-xl p-1 shadow-md">
                            <DropdownMenuItem
                                onClick={() => onEditService && onEditService(service)}
                                className="flex items-center gap-2 text-xs font-medium cursor-pointer"
                            >
                                <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                                <span>Edit Service</span>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                                onClick={() => onDeleteService && onDeleteService(service.id, service.name)}
                                className="flex items-center gap-2 text-xs font-medium text-destructive focus:text-destructive cursor-pointer"
                            >
                                <Trash2 className="h-3.5 w-3.5 text-destructive" />
                                <span>Delete</span>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>

            {/* Description */}
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {service.description}
            </p>

            {/* Duration Options */}
            <div className="mt-4 flex flex-wrap items-center gap-4">
                {service.options.map((option, idx) => {
                    const checked = isOptionSelected(option.duration, option.price);
                    return (
                        <label
                            key={`${option.duration}-${option.price}-${idx}`}
                            className="flex cursor-pointer items-center gap-2 text-sm text-foreground"
                        >
                            <Checkbox
                                checked={checked}
                                onCheckedChange={() =>
                                    onToggleOption(service.id, service.name, option.duration, option.price)
                                }
                            />
                            <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>{option.duration} min</span>
                            <span className="font-semibold">{formatCurrencyINR(option.price)}</span>
                        </label>
                    );
                })}
            </div>
        </div>
    );
}

