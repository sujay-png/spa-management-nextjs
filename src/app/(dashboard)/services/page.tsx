"use client";

import { useState, useEffect, useRef } from "react";
import { SelectedService, ServiceItem } from "@/models/types";
import { AddServiceDialog } from "./components/add-service-dialog";
import { EditServiceDialog } from "./components/edit-service-dialog";
import { BookSelectedDialog } from "./components/book-selected-dialog";
import { servicesService } from "./actions/services-actions";
import { useErrorAlert } from "@/components/shared/error-alert-provider";
import { Pencil, Trash2, Plus, Maximize2, Minimize2 } from "lucide-react";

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
  const [selectedServices, setSelectedServices] = useState<SelectedService[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>("");

  // Dialog states
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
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
    } catch (err) {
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

  // Handle duration option selection / toggle
  const handleToggleOption = (
    serviceId: string,
    serviceName: string,
    duration: number,
    price: number
  ) => {
    setSelectedServices((prev) => {
      const exists = prev.some(
        (s) =>
          s.serviceId === serviceId &&
          s.duration === duration &&
          s.price === price
      );

      if (exists) {
        return prev.filter(
          (s) =>
            !(
              s.serviceId === serviceId &&
              s.duration === duration &&
              s.price === price
            )
        );
      } else {
        return [...prev, { serviceId, serviceName, duration, price }];
      }
    });
  };

  const isOptionSelected = (
    serviceId: string,
    duration: number,
    price: number
  ) => {
    return selectedServices.some(
      (s) =>
        s.serviceId === serviceId &&
        s.duration === duration &&
        s.price === price
    );
  };

  // Clear selections
  const handleClearAll = () => {
    setSelectedServices([]);
  };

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
      setSelectedServices((prev) =>
        prev.filter((s) => s.serviceId !== serviceId)
      );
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

  const totalAmount = selectedServices.reduce((sum, s) => sum + s.price, 0);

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
          ? "fixed inset-0 z-40 overflow-y-auto bg-[#1c150c] text-[#f2ecd6] font-sans antialiased selection:bg-[#e8d27c] selection:text-[#1a2010]"
          : "min-h-screen bg-[#1c150c] text-[#f2ecd6] font-sans antialiased selection:bg-[#e8d27c] selection:text-[#1a2010] -m-6 sm:-m-8"
      }
    >
      <style jsx global>{`
        @import url("https://fonts.googleapis.com/css2?family=EB+Garamond:wght@400;500;600&family=Source+Sans+3:wght@400;600;700&display=swap");

        .font-garamond {
          font-family: "EB Garamond", Georgia, serif;
        }
        .hero-gradient-left {
          background: radial-gradient(
              60% 90% at 25% 70%,
              rgba(214, 160, 80, 0.45),
              transparent 70%
            ),
            radial-gradient(
              40% 60% at 80% 20%,
              rgba(120, 80, 40, 0.5),
              transparent 70%
            ),
            linear-gradient(120deg, #3a2812, #20170a 70%);
        }
        .hero-gradient-right {
          background: radial-gradient(
              55% 90% at 70% 60%,
              rgba(200, 150, 80, 0.4),
              transparent 70%
            ),
            radial-gradient(
              40% 60% at 15% 30%,
              rgba(110, 80, 40, 0.5),
              transparent 70%
            ),
            linear-gradient(240deg, #33240f, #1d1409 70%);
        }
        .panel-olive {
          background-color: #2f3a1c;
          background-image: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 900'><g fill='%23141a0a' fill-opacity='.35' stroke='%23141a0a' stroke-opacity='.5'><path d='M-40 120C120 20 300 40 380 200 260 260 80 250 -40 120Z'/><path d='M520 -40C700 40 780 220 700 360 560 280 480 120 520 -40Z'/><path d='M60 520C220 440 400 520 430 700 270 760 120 680 60 520Z'/><path d='M560 600C700 560 840 640 860 800 720 860 590 780 560 600Z'/></g><g stroke='%23141a0a' stroke-opacity='.35' fill='none'><path d='M-20 130C120 120 260 150 370 200M60 520C200 560 340 620 420 700M520 -30C560 120 640 240 700 350M570 610C680 680 780 760 850 800'/></g></svg>");
          background-position: center;
          background-size: cover;
          box-shadow: inset 0 0 120px rgba(0, 0, 0, 0.45);
        }
      `}</style>

      {/* 1. Header Section */}
      <header className="bg-[#140e08] px-6 py-12 text-center border-b border-[#281d11]">
        <h1 className="font-garamond text-4xl sm:text-6xl text-white font-normal tracking-tight mb-2.5">
          Service Menu
        </h1>
        <p className="text-[#c9c3a6] text-base sm:text-lg max-w-xl mx-auto">
          Choose the treatments that will make your day perfect
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded border border-[#e8d27c] text-[#e8d27c] hover:bg-[#e8d27c] hover:text-[#1a2010] text-sm font-semibold transition-all cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" /> Add service
          </button>
          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded border border-[#e8d27c]/60 text-[#f2ecd6] hover:bg-[#e8d27c] hover:text-[#1a2010] hover:border-[#e8d27c] text-sm font-semibold transition-all cursor-pointer shadow-xs"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-4 h-4" /> Exit Full Screen
              </>
            ) : (
              <>
                <Maximize2 className="w-4 h-4" /> Full Screen
              </>
            )}
          </button>
        </div>
      </header>

      {/* 2. Sticky Category Navigation Bar */}
      <nav className="sticky top-0 z-20 bg-[#140e08] border-b border-[#281d11] shadow-md">
        <div
          ref={navRef}
          className="w-full flex items-center gap-1.5 overflow-x-auto px-6 sm:px-10 py-2.5 scrollbar-none"
        >
          {categories.map((cat, idx) => {
            const id = `cat-${idx}`;
            const isActive = activeCategory === id;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => scrollToCategory(id)}
                className={`whitespace-nowrap px-3.5 py-1.5 rounded text-sm transition-all cursor-pointer ${
                  isActive
                    ? "bg-[#e8d27c] text-[#1a2010] font-semibold"
                    : "text-[#c9c3a6] hover:text-white hover:bg-[#202713]"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </nav>

      {/* 3. Main Catalog Container (Full Width) */}
      <main className="w-full px-4 sm:px-8 pt-7 pb-36 space-y-8">
        {isLoading ? (
          <div className="py-24 text-center text-[#c9c3a6] text-base">
            Loading Ira Spa treatments...
          </div>
        ) : (
          categories.map((cat, idx) => {
            const catServices = services.filter(
              (s) => (s.category || "General") === cat
            );
            const intro = CATEGORY_INTROS[cat] || "";

            return (
              <section key={cat} id={`cat-${idx}`} className="scroll-mt-16">
                {/* Hero Banner (Always Left Aligned) */}
                <div className="relative min-h-[240px] sm:min-h-[280px] rounded-t flex items-center p-8 sm:p-12 overflow-hidden hero-gradient-left justify-start">
                  <div className="max-w-2xl z-10">
                    <h2 className="font-garamond text-4xl sm:text-5xl text-white font-normal leading-none mb-3.5">
                      {cat}
                    </h2>
                    {intro && (
                      <p className="text-white text-sm sm:text-[16.5px] leading-relaxed text-justify opacity-95">
                        {intro}
                      </p>
                    )}
                  </div>
                </div>

                {/* Olive Treatments Panel */}
                <div className="panel-olive p-8 sm:p-12 pb-10 rounded-b mb-8 w-full">
                  <div className="space-y-8 w-full">
                    {catServices.map((service) => {
                      const durations = service.options.map((o) => o.duration);
                      const prices = service.options.map((o) => o.price);

                      return (
                        <article
                          key={service.id}
                          className="grid grid-cols-1 md:grid-cols-[1fr_220px] gap-6 md:gap-10 items-start pb-6 border-b border-[#3d4a24]/50 last:border-0 last:pb-0"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="font-bold text-[17px] text-[#e8d27c] uppercase tracking-wide">
                                {service.name}{" "}
                                {durations.length > 0 && (
                                  <small className="font-normal normal-case text-[#f2ecd6] text-base ml-1">
                                    ({durations.join("/")} min)
                                  </small>
                                )}
                              </h3>

                              {/* Staff Actions (Edit / Delete) */}
                              <div className="flex items-center gap-1.5 opacity-60 hover:opacity-100 transition-opacity">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEdit(service)}
                                  title="Edit Service"
                                  className="p-1 text-[#c9c3a6] hover:text-[#e8d27c] rounded"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleDeleteService(service.id, service.name)
                                  }
                                  title="Delete Service"
                                  className="p-1 text-[#c9c3a6] hover:text-red-400 rounded"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {service.description && (
                              <p className="mt-1 text-[#f2ecd6] text-[15px] sm:text-[16.5px] leading-relaxed max-w-4xl">
                                {service.description}
                              </p>
                            )}

                            {/* Duration Option Selector Pills */}
                            <div className="flex flex-wrap gap-2 mt-3">
                              {service.options.map((opt) => {
                                const checked = isOptionSelected(
                                  service.id,
                                  opt.duration,
                                  opt.price
                                );

                                return (
                                  <button
                                    key={opt.duration}
                                    type="button"
                                    onClick={() =>
                                      handleToggleOption(
                                        service.id,
                                        service.name,
                                        opt.duration,
                                        opt.price
                                      )
                                    }
                                    className={`px-3.5 py-1.5 rounded text-sm transition-all cursor-pointer border ${
                                      checked
                                        ? "bg-[#e8d27c] text-[#1a2010] font-semibold border-[#e8d27c] shadow-xs"
                                        : "border-[#e8d27c]/60 text-[#f2ecd6] bg-[#0a0e05]/35 hover:bg-[#e8d27c]/20"
                                    }`}
                                  >
                                    {opt.duration} min · {formatINR(opt.price)}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Right Column: Price summary string */}
                          <div className="hidden md:block text-right font-medium text-[16.5px] text-[#f2ecd6] pt-1">
                            {prices.join("/")}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          })
        )}
      </main>

      {/* 5. Floating Bottom Selection Bar matching .bar */}
      {selectedServices.length > 0 && (
        <aside className="fixed left-1/2 -translate-x-1/2 bottom-5 z-40 w-[min(540px,calc(100%-28px))] bg-[#e8d27c] text-[#1a2010] rounded-md px-5 py-2.5 flex items-center justify-between shadow-2xl transition-all animate-in fade-in slide-in-from-bottom-4">
          <div className="text-sm sm:text-base">
            <b className="font-bold text-lg">{formatINR(totalAmount)}</b> ·{" "}
            <span>{selectedServices.length} selected</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClearAll}
              className="text-[#1a2010] font-semibold text-sm px-3 py-1.5 hover:underline cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setIsBookingOpen(true)}
              className="bg-[#1a2010] text-[#e8d27c] font-bold text-sm px-5 py-2 rounded hover:bg-black transition-colors cursor-pointer shadow-sm"
            >
              Continue
            </button>
          </div>
        </aside>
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

      {/* Book Selected / Client Intake Consultation Dialog */}
      <BookSelectedDialog
        open={isBookingOpen}
        onOpenChange={setIsBookingOpen}
        selectedServices={selectedServices}
        onSuccess={handleClearAll}
      />
    </div>
  );
}
