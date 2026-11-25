"use client";

import { useState, useEffect } from "react";
import {
  Pencil,
  Layers,
  FileText,
  Clock,
  Plus,
  Trash2,
  X,
  Sparkles,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ServiceItem } from "@/models/types";
import { servicesService } from "../actions/services-actions";

interface EditServiceDialogProps {
  service: ServiceItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdateService: (updated: ServiceItem) => void;
}

export function EditServiceDialog({
  service,
  open,
  onOpenChange,
  onUpdateService,
}: EditServiceDialogProps) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [options, setOptions] = useState<{ duration: string; price: string }[]>([]);
  const [errors, setErrors] = useState<{ name?: string; category?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    if (service) {
      setName(service.name);
      setCategory(service.category);
      setDescription(service.description || "");
      setOptions(
        service.options && service.options.length > 0
          ? service.options.map((opt) => ({
              duration: String(opt.duration),
              price: String(opt.price),
            }))
          : [{ duration: "60", price: "2200" }]
      );
      setErrors({});
      setServerError(null);
    }
  }, [service]);

  const handleAddOption = () => {
    setOptions((prev) => {
      const lastOpt = prev[prev.length - 1];
      const nextDuration =
        lastOpt && lastOpt.duration ? String(Number(lastOpt.duration) + 30) : "90";
      const nextPrice =
        lastOpt && lastOpt.price ? String(Number(lastOpt.price) + 800) : "3000";
      return [...prev, { duration: nextDuration, price: nextPrice }];
    });
  };

  const handleRemoveOption = (index: number) => {
    if (options.length <= 1) return;
    setOptions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleOptionChange = (
    index: number,
    field: "duration" | "price",
    val: string
  ) => {
    setOptions((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: val };
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    if (!service?.id) {
      setServerError("Invalid service ID");
      return;
    }

    const newErrors: { name?: string; category?: string } = {};
    if (!name.trim()) newErrors.name = "Service name is required";
    if (!category.trim()) newErrors.category = "Category is required";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const finalOptions =
      options.length > 0
        ? options.map((opt) => ({
            duration: Number(opt.duration) || 60,
            price: Number(opt.price) || 2000,
          }))
        : [{ duration: 60, price: 2000 }];

    setIsSubmitting(true);

    try {
      const updated = await servicesService.update(service.id, {
        name: name.trim().toUpperCase(),
        category: category.trim(),
        description: description.trim(),
        options: finalOptions,
      });

      if (onUpdateService) {
        onUpdateService(updated);
      }

      onOpenChange(false);
    } catch (err: any) {
      setServerError(err.message || "Failed to update service");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="w-[95vw] max-w-[960px] sm:max-w-[960px] gap-0 overflow-hidden rounded-2xl border border-border bg-card p-0 shadow-2xl font-sans"
      >
        {/* Monochromatic Black/Dark Header */}
        <div className="flex items-center justify-between bg-zinc-900 px-6 py-4 text-zinc-100">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-800 text-zinc-100 border border-zinc-700">
              <Pencil className="h-4 w-4" />
            </div>
            <div>
              <DialogTitle className="text-lg font-semibold tracking-tight text-zinc-100">
                Edit Service
              </DialogTitle>
              <p className="text-xs text-zinc-400">
                Update service details, duration, and pricing options
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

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
                  htmlFor="editServiceName"
                  className="flex items-center gap-1.5 text-xs font-semibold text-foreground"
                >
                  <Sparkles className="h-3.5 w-3.5 text-muted-foreground" />
                  Service Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="editServiceName"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors({ ...errors, name: undefined });
                  }}
                  placeholder="e.g. Balinese Therapy"
                  className="h-10 rounded-xl bg-background border-border text-sm focus:ring-1 focus:ring-zinc-800"
                />
                {errors.name && (
                  <p className="text-xs text-destructive">{errors.name}</p>
                )}
              </div>

              {/* Category */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="editServiceCategory"
                  className="flex items-center gap-1.5 text-xs font-semibold text-foreground"
                >
                  <Layers className="h-3.5 w-3.5 text-muted-foreground" />
                  Category <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="editServiceCategory"
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    if (errors.category)
                      setErrors({ ...errors, category: undefined });
                  }}
                  placeholder="e.g. Body Massage"
                  className="h-10 rounded-xl bg-background border-border text-sm focus:ring-1 focus:ring-zinc-800"
                />
                {errors.category && (
                  <p className="text-xs text-destructive">{errors.category}</p>
                )}
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="editServiceDescription"
                  className="flex items-center gap-1.5 text-xs font-semibold text-foreground"
                >
                  <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                  Description
                </Label>
                <Textarea
                  id="editServiceDescription"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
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

              <div className="space-y-3">
                {options.map((opt, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 shadow-2xs"
                  >
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-900 text-xs font-bold border border-zinc-200">
                      {index + 1}
                    </div>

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

                    {options.length > 1 && (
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
                onClick={() => onOpenChange(false)}
                className="h-10 px-6 rounded-xl cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-10 px-6 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? "Updating..." : "Update Service"}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
