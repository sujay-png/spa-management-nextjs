"use client";

import { useState } from "react";
import {
  Layers,
  FileText,
  Clock,
  Plus,
  Trash2,
  Check,
  X,
  Sparkles,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ServiceFormValues, ServiceItem } from "@/models/types";
import { formatCurrencyINR } from "@/lib/formatters";
import { servicesService } from "../actions/services-actions";

const initialValues: ServiceFormValues = {
  name: "",
  category: "Body Massage",
  description: "",
  options: [{ duration: "60", price: "2200" }],
};

interface AddServiceDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onAddService?: (service: ServiceItem) => void;
  trigger?: React.ReactNode;
}

export function AddServiceDialog({
  open: controlledOpen,
  onOpenChange: setControlledOpen,
  onAddService,
  trigger,
}: AddServiceDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;

  const [form, setForm] = useState<ServiceFormValues>(initialValues);
  const [errors, setErrors] = useState<{ name?: string; category?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const handleOpenChange = (newOpen: boolean) => {
    if (isControlled && setControlledOpen) {
      setControlledOpen(newOpen);
    } else {
      setInternalOpen(newOpen);
    }
    if (!newOpen) {
      setForm(initialValues);
      setErrors({});
      setServerError(null);
      setIsSubmitting(false);
    }
  };

  const handleAddOption = () => {
    setForm((prev) => {
      const lastOpt = prev.options[prev.options.length - 1];
      const nextDuration =
        lastOpt && lastOpt.duration ? String(Number(lastOpt.duration) + 30) : "90";
      const nextPrice =
        lastOpt && lastOpt.price ? String(Number(lastOpt.price) + 800) : "3000";
      return {
        ...prev,
        options: [...prev.options, { duration: nextDuration, price: nextPrice }],
      };
    });
  };

  const handleRemoveOption = (index: number) => {
    if (form.options.length <= 1) return;
    setForm((prev) => ({
      ...prev,
      options: prev.options.filter((_, i) => i !== index),
    }));
  };

  const handleOptionChange = (
    index: number,
    field: "duration" | "price",
    value: string
  ) => {
    setForm((prev) => {
      const nextOptions = [...prev.options];
      nextOptions[index] = { ...nextOptions[index], [field]: value };
      return { ...prev, options: nextOptions };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const newErrors: { name?: string; category?: string } = {};
    if (!form.name.trim()) newErrors.name = "Service name is required";
    if (!form.category.trim()) newErrors.category = "Category is required";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const finalOptions =
      form.options.length > 0
        ? form.options.map((opt) => ({
            duration: Number(opt.duration) || 60,
            price: Number(opt.price) || 2000,
          }))
        : [{ duration: 60, price: 2000 }];

    setIsSubmitting(true);

    try {
      const newService = await servicesService.create({
        name: form.name.trim().toUpperCase(),
        category: form.category.trim(),
        description: form.description.trim(),
        options: finalOptions,
      });

      if (onAddService) {
        onAddService(newService);
      }

      handleOpenChange(false);
    } catch (err: any) {
      setServerError(err.message || "Failed to save service");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {trigger ? (
        <DialogTrigger asChild>{trigger}</DialogTrigger>
      ) : !isControlled ? (
        <DialogTrigger asChild>
          <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-zinc-800 cursor-pointer">
            <Plus className="h-4 w-4" />
            <span>Add Service</span>
          </button>
        </DialogTrigger>
      ) : null}

      <DialogContent
        showCloseButton={false}
        className="w-[95vw] max-w-[960px] sm:max-w-[960px] gap-0 overflow-hidden rounded-2xl border border-border bg-card p-0 shadow-2xl font-sans"
      >
        {/* Monochromatic Black/Dark Header */}
        <div className="flex items-center justify-between bg-zinc-900 px-6 py-4 text-zinc-100">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-800 text-zinc-100 border border-zinc-700">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-semibold tracking-tight text-zinc-100">
                Add New Service
              </DialogTitle>
              <p className="text-xs text-zinc-400">
                Configure service details and duration/pricing options
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleOpenChange(false)}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} noValidate>
          <div className="max-h-[calc(85vh-160px)] space-y-6 overflow-y-auto p-6 sm:p-8 font-sans">
            {/* SECTION 1: BASIC INFORMATION */}
            <div className="space-y-4">
              <p className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                Basic Information
              </p>

              {/* Service Name */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="serviceName"
                  className="flex items-center gap-1.5 text-xs font-semibold text-foreground"
                >
                  <Sparkles className="h-3.5 w-3.5 text-muted-foreground" />
                  Service Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="serviceName"
                  value={form.name}
                  onChange={(e) => {
                    setForm({ ...form, name: e.target.value });
                    if (errors.name) setErrors({ ...errors, name: undefined });
                  }}
                  placeholder="e.g. Classic Swedish Therapy"
                  aria-invalid={!!errors.name}
                  className="h-10 rounded-xl bg-background border-border text-sm focus:ring-1 focus:ring-zinc-800"
                />
                {errors.name && (
                  <p className="text-xs text-destructive">{errors.name}</p>
                )}
              </div>

              {/* Category */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="serviceCategory"
                  className="flex items-center gap-1.5 text-xs font-semibold text-foreground"
                >
                  <Layers className="h-3.5 w-3.5 text-muted-foreground" />
                  Category <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="serviceCategory"
                  value={form.category}
                  onChange={(e) => {
                    setForm({ ...form, category: e.target.value });
                    if (errors.category)
                      setErrors({ ...errors, category: undefined });
                  }}
                  placeholder="e.g. Body Massage"
                  aria-invalid={!!errors.category}
                  className="h-10 rounded-xl bg-background border-border text-sm focus:ring-1 focus:ring-zinc-800"
                />
                {errors.category && (
                  <p className="text-xs text-destructive">{errors.category}</p>
                )}
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="serviceDescription"
                  className="flex items-center gap-1.5 text-xs font-semibold text-foreground"
                >
                  <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                  Description
                </Label>
                <Textarea
                  id="serviceDescription"
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Brief overview of the treatment and benefits..."
                  className="resize-none rounded-xl bg-background border-border text-sm focus:ring-1 focus:ring-zinc-800"
                />
              </div>
            </div>

            <hr className="border-border" />

            {/* SECTION 2: DURATION & PRICING OPTIONS */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                  Duration & Pricing Options
                </p>
                <button
                  type="button"
                  onClick={handleAddOption}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-foreground hover:text-foreground/70 transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Option</span>
                </button>
              </div>

              {/* Dynamic Option Cards */}
              <div className="space-y-3">
                {form.options.map((opt, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 shadow-2xs"
                  >
                    {/* Monochromatic Number Badge */}
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-900 text-xs font-bold border border-zinc-200">
                      {index + 1}
                    </div>

                    {/* Duration Input */}
                    <div className="flex-1 space-y-1">
                      <Label className="flex items-center gap-1 text-[11px] text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        Duration (minutes)
                      </Label>
                      <Input
                        type="number"
                        value={opt.duration}
                        onChange={(e) =>
                          handleOptionChange(index, "duration", e.target.value)
                        }
                        placeholder="e.g. 60"
                        className="h-9 rounded-lg bg-background border-border text-xs"
                      />
                    </div>

                    {/* Price Input */}
                    <div className="flex-1 space-y-1">
                      <Label className="flex items-center gap-1 text-[11px] text-muted-foreground">
                        <span>₹</span> Price (₹)
                      </Label>
                      <Input
                        type="number"
                        value={opt.price}
                        onChange={(e) =>
                          handleOptionChange(index, "price", e.target.value)
                        }
                        placeholder="e.g. 2200"
                        className="h-9 rounded-lg bg-background border-border text-xs"
                      />
                    </div>

                    {/* Trash Button */}
                    {form.options.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveOption(index)}
                        className="mt-4 p-1.5 text-muted-foreground hover:text-destructive rounded-md transition-colors cursor-pointer"
                        aria-label="Remove option"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <hr className="border-border" />

            {/* SECTION 3: LIVE CARD PREVIEW */}
            <div className="space-y-2">
              <p className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                Live Card Preview
              </p>
              <div className="rounded-xl border border-border bg-card p-4 shadow-2xs space-y-2.5">
                <h4 className="text-sm font-bold tracking-wide text-foreground uppercase">
                  {form.name.trim() || "SERVICE TITLE"}
                </h4>
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {form.description.trim() ||
                    "Description of the treatment will appear here..."}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {form.options.map((opt, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-1.5 text-xs text-foreground bg-muted/40 px-2.5 py-1 rounded-lg border border-border"
                    >
                      <Check className="h-3 w-3 text-zinc-900" />
                      <span>{opt.duration || "60"} min</span>
                      <span className="font-semibold">
                        {formatCurrencyINR(Number(opt.price) || 2200)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="border-t border-border bg-card p-4 sm:px-8 flex flex-col gap-2">
            {serverError && (
              <p className="text-xs text-destructive text-right">{serverError}</p>
            )}
            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                className="h-10 px-6 rounded-xl cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-10 px-6 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? "Saving..." : "Save Service"}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
