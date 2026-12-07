"use client";

import { useState, useEffect, useRef } from "react";
import { ServiceItem } from "@/models/types";
import { AddServiceDialog } from "./components/add-service-dialog";
import { EditServiceDialog } from "./components/edit-service-dialog";
import { servicesService } from "./actions/services-actions";
import { useErrorAlert } from "@/components/shared/error-alert-provider";
import { Pencil, Trash2, Plus, Maximize2, Minimize2 } from "lucide-react";
import { Button } from "@/components/ui/button";

// Category Introductions from Ira Spa Menu
const CATEGORY_INTROS: Record<string, string> = {
  "Body Massage":
    "A Deep relaxing, rhythmic full body massage releases knots and tensions within deep muscular layers using a sequence of slow movements and pressure point techniques",
  "Herbal Therapy":
    "To provide deep relaxation while relieving stress and fatigue, and improving health by using the medieval 'poultices' and 'hot stones with herbal oil",
  "Thai Therapy":
    "An ancient healing system that combines broad and targeted acupressure, stimulation and manipulation of energy lines and assisted yoga postures",
  "Body Polishing":
    "A popular body treatment that exfoliates and hydrates your skin, leaving it smooth, soft and glowing with a uniform tone across the body",
  "Clean-Ups And Facial-Essential":
    "Let our well trained aestheticians take over and grant you a nourished, smooth, and radiant skin",
  "Facial-Premium And Signature":
    "Let our well trained aestheticians take over and grant you a nourished, smooth, and radiant skin",
  "Quick Massage":
    "A soothing massage using different kind of essential oils for relaxing and de-stressing",
  "Foot Spa":
    "A soothing massage using different kind of essential oils for relaxing and de-stressing",
};

function formatINR(n: number): string {
  return "₹" + n.toLocaleString("en-IN");
}

export default function ServicesPage() {
  const { showError, confirm } = useErrorAlert();
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>("");

  // Dialog states
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const navRef = useRef<HTMLDivElement>(null);

  // Keep fullscreen state in sync if user exits via Esc
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Fallback to CSS-only fullscreen if browser blocks native fullscreen API
      setIsFullscreen((prev) => !prev);
    }
  };

  // Load services from database / catalog
  useEffect(() => {
    async function loadServices() {
      setIsLoading(true);
      try {
        const data = await servicesService.getAll();
        setServices(data);
      } catch (err: unknown) {
        console.error("Failed to load services:", err);
      } finally {
        setIsLoading(false);
      }
    }
    loadServices();
  }, []);

  // Compute categories maintaining canonical PDF ordering
  const defaultCategoryOrder = [
    "Body Massage",
    "Herbal Therapy",
    "Thai Therapy",
    "Body Polishing",
    "Clean-Ups And Facial-Essential",
    "Facial-Premium And Signature",
    "Quick Massage",
    "Foot Spa",
  ];

  const presentCategories = Array.from(
    new Set(services.map((s) => s.category || "General"))
  );

  const categories = [
    ...defaultCategoryOrder.filter((c) => presentCategories.includes(c)),
    ...presentCategories.filter((c) => !defaultCategoryOrder.includes(c)),
  ];

  // IntersectionObserver for active sticky nav tab tracking
  useEffect(() => {
    if (categories.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveCategory(entry.target.id);
          }
        });
      },
      { rootMargin: "-25% 0px -65% 0px" }
    );

    categories.forEach((_, idx) => {
      const el = document.getElementById(`cat-${idx}`);
      if (el) observer.observe(el);
    });

    const relaxEl = document.getElementById("relax-section");
    if (relaxEl) observer.observe(relaxEl);

    return () => observer.disconnect();
  }, [categories]);

  // Delete service
  const handleDeleteService = async (serviceId: string, serviceName: string) => {
    if (!serviceId) return;
    const confirmed = await confirm({
      title: "Delete service",
      description: `Are you sure you want to delete "${serviceName}"? This action cannot be undone.`,
    });
    if (!confirmed) return;

    try {
      await servicesService.delete(serviceId);
      setServices((prev) => prev.filter((s) => s.id !== serviceId));
    } catch (err: unknown) {
      showError("Failed to delete service: " + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleOpenEdit = (service: ServiceItem) => {
    setEditingService(service);
    setIsEditOpen(true);
  };

  const handleAddService = (newService: ServiceItem) => {
    setServices((prev) => [newService, ...prev]);
  };

  const handleUpdateService = (updated: ServiceItem) => {
    setServices((prev) =>
      prev.map((s) => (s.id === updated.id ? updated : s))
    );
  };

  // Smooth scroll to category
  const scrollToCategory = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div
      className={
        isFullscreen
          ? "fixed inset-0 z-40 overflow-y-auto bg-background p-6 sm:p-8 space-y-6"
          : "w-full space-y-6 pb-24"
      }
    >
      {/* 1. Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[32px] font-heading font-semibold tracking-tight text-foreground leading-tight">
            Service Menu
          </h1>
          <p className="mt-1 text-[16px] text-muted-foreground leading-normal">
            Manage your spa services, durations, and pricing
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleToggleFullscreen}
            className="inline-flex items-center gap-2 cursor-pointer"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-4 w-4" />
                Exit Full Screen
              </>
            ) : (
              <>
                <Maximize2 className="h-4 w-4" />
                Full Screen
              </>
            )}
          </Button>
          <Button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Service
          </Button>
        </div>
      </div>

      {/* 2. Sticky Category Navigation */}
      {categories.length > 0 && (
        <nav
          ref={navRef}
          className="sticky top-0 z-30 -mx-2 px-2 py-2.5 bg-background/95 backdrop-blur-md border-b border-border flex items-center flex-wrap gap-2"
        >
          {categories.map((cat, idx) => {
            const catId = `cat-${idx}`;
            const isActive = activeCategory === catId;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setActiveCategory(catId);
                  scrollToCategory(catId);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors cursor-pointer border ${
                  isActive
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card text-foreground border-border hover:bg-muted"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </nav>
      )}

      {/* 3. Service Categories & Cards */}
      {isLoading ? (
        <div className="py-16 text-center text-sm text-muted-foreground">
          Loading services...
        </div>
      ) : services.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center">
          <p className="text-base font-medium text-foreground">No services found</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Click &quot;Add Service&quot; above to create your first treatment.
          </p>
        </div>
      ) : (
        <div className="space-y-10">
          {categories.map((cat, idx) => {
            const catId = `cat-${idx}`;
            const catServices = services.filter(
              (s) => (s.category || "General") === cat
            );
            const intro =
              CATEGORY_INTROS[cat] ||
              "Rejuvenating spa treatments tailored to soothe your body and mind.";

            return (
              <section key={cat} id={catId} className="scroll-mt-20 space-y-4">
                <div>
                  <h2 className="text-xl font-heading font-semibold text-foreground">
                    {cat}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground max-w-3xl">
                    {intro}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {catServices.map((service) => {
                    const durations = service.options.map((o) => o.duration);

                    return (
                      <article
                        key={service.id}
                        className="min-w-0 overflow-hidden flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-xs transition-colors hover:border-primary/40"
                      >
                        <div className="min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="text-base font-semibold text-foreground break-words">
                                {service.name}
                              </h3>
                              {durations.length > 0 && (
                                <p className="text-xs text-muted-foreground mt-0.5">
                                  {durations.join(" / ")} min
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(service)}
                                title="Edit Service"
                                className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleDeleteService(service.id, service.name)
                                }
                                title="Delete Service"
                                className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>

                          {service.description && (
                            <p className="mt-2.5 text-sm text-muted-foreground leading-relaxed break-words [overflow-wrap:anywhere]">
                              {service.description}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t border-border/60">
                          {service.options.map((opt) => (
                            <span
                              key={opt.duration}
                              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-background text-foreground border border-border"
                            >
                              {opt.duration} min · {formatINR(opt.price)}
                            </span>
                          ))}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Add Service Dialog */}
      <AddServiceDialog
        open={isAddOpen}
        onOpenChange={setIsAddOpen}
        onAddService={handleAddService}
      />

      {/* Edit Service Dialog */}
      <EditServiceDialog
        service={editingService}
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        onUpdateService={handleUpdateService}
      />
    </div>
  );
}
