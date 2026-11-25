"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Clock,
  User,
  Mail,
  Phone,
  MapPin,
  CreditCard,
  UserPlus,
  X,
  Loader2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { SelectedService, Booking } from "@/models/types";
import { formatCurrencyINR } from "@/lib/formatters";
import { bookingsService } from "@/app/(dashboard)/bookings/actions/bookings-actions";
import { authService } from "@/app/(auth)/login/actions/auth-actions";
import { supabase } from "@/lib/supabase-browser";
import { NewBillDialog } from "@/app/(dashboard)/payments/components/new-bill-dialog";

interface BookSelectedDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedServices: SelectedService[];
  onSuccess: () => void;
}

export function BookSelectedDialog({
  open,
  onOpenChange,
  selectedServices,
  onSuccess,
}: BookSelectedDialogProps) {
  const router = useRouter();

  // Basic Information States
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [age, setAge] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [loyaltyCardNo, setLoyaltyCardNo] = useState("");

  // Goals & Concerns States
  const [massageGoals, setMassageGoals] = useState<string[]>([]);
  const [bodyFocusAreas, setBodyFocusAreas] = useState<string[]>([]);

  // Health History States (Yes / No)
  const [skinAllergy, setSkinAllergy] = useState<string | null>(null);
  const [isPregnant, setIsPregnant] = useState<string | null>(null);
  const [cardiacProblems, setCardiacProblems] = useState<string | null>(null);
  const [recentSurgery, setRecentSurgery] = useState<string | null>(null);

  // Lifestyle States
  const [lifestyleType, setLifestyleType] = useState<string | null>(null);
  const [sessionFrequency, setSessionFrequency] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [billingBooking, setBillingBooking] = useState<Booking | null>(null);
  const [billedItems, setBilledItems] = useState<Array<{ description: string; qty: number; rate: number; amount: number }>>([]);

  // Auto-populate current date and formatted time on dialog open
  useEffect(() => {
    if (open) {
      const now = new Date();
      const dd = String(now.getDate()).padStart(2, "0");
      const mm = String(now.getMonth() + 1).padStart(2, "0");
      const yyyy = now.getFullYear();
      setDate(`${dd}/${mm}/${yyyy}`);

      let hours = now.getHours();
      const minutes = String(now.getMinutes()).padStart(2, "0");
      const ampm = hours >= 12 ? "PM" : "AM";
      hours = hours % 12 || 12;
      setTime(`${String(hours).padStart(2, "0")}:${minutes} ${ampm}`);
    }
  }, [open]);

  // Helpers for multi-select checkboxes
  const toggleGoal = (goal: string) => {
    setMassageGoals((prev) =>
      prev.includes(goal) ? prev.filter((g) => g !== goal) : [...prev, goal]
    );
  };

  const toggleFocusArea = (area: string) => {
    setBodyFocusAreas((prev) =>
      prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area]
    );
  };

  const uniqueServiceNames = Array.from(
    new Set(selectedServices.map((s) => s.serviceName))
  ).join(", ");
  const totalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setError("Please enter customer name");
      return;
    }
    if (!phone.trim()) {
      setError("Please enter phone number");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const profile = await authService.getProfile();
      const businessId = profile?.businessId;

      // 1. Insert into 'clients' table (as done in Ira Spa service.iraspa.in)
      try {
        await supabase.from("clients").insert([
          {
            business_ref: businessId || null,
            date,
            time,
            name: customerName.trim(),
            age: age.trim() || null,
            email: email.trim() || null,
            phone: phone.trim(),
            location: location.trim() || null,
            loyalty_card_no: loyaltyCardNo.trim() || null,
            massage_goal: massageGoals.join(", "),
            body_focus_area: bodyFocusAreas.join(", "),
            skin_allergy: skinAllergy,
            is_pregnant: isPregnant,
            cardiac_problems: cardiacProblems,
            recent_surgery: recentSurgery,
            lifestyle_type: lifestyleType,
            session_frequency: sessionFrequency,
            service_name: uniqueServiceNames || "Spa Treatment",
          },
        ]);
      } catch (clientErr) {
        console.warn("Client intake sync note:", clientErr);
      }

      // Build full intake details string to save in Booking.requirements_booking
      const detailParts: string[] = [];
      if (age.trim()) detailParts.push(`Age: ${age.trim()}`);
      if (email.trim()) detailParts.push(`Email: ${email.trim()}`);
      if (location.trim()) detailParts.push(`Location: ${location.trim()}`);
      if (loyaltyCardNo.trim()) detailParts.push(`Loyalty Card: ${loyaltyCardNo.trim()}`);
      if (massageGoals.length > 0) detailParts.push(`Goals: ${massageGoals.join(", ")}`);
      if (bodyFocusAreas.length > 0) detailParts.push(`Focus: ${bodyFocusAreas.join(", ")}`);
      if (skinAllergy) detailParts.push(`Skin Allergy: ${skinAllergy}`);
      if (isPregnant) detailParts.push(`Pregnant: ${isPregnant}`);
      if (cardiacProblems) detailParts.push(`Cardiac: ${cardiacProblems}`);
      if (recentSurgery) detailParts.push(`Recent Surgery: ${recentSurgery}`);
      if (lifestyleType) detailParts.push(`Lifestyle: ${lifestyleType}`);
      if (sessionFrequency) detailParts.push(`Frequency: ${sessionFrequency}`);
      const bookingDetailsText = detailParts.join(" | ");

      // 2. Also register booking in Booking & Customers tables with all details
      const createdBooking = await bookingsService.create({
        customerName: customerName.trim(),
        phone: phone.trim(),
        serviceId: selectedServices[0]?.serviceId,
        service: uniqueServiceNames || "Spa Treatment",
        paymentStatus: "Unpaid",
        date,
        time,
        status: "Confirmed",
        totalAmount: totalPrice,
        bookingDetails: bookingDetailsText,
      });

      const itemsForBill = selectedServices.map((s) => ({
        description: `${s.serviceName} (${s.duration} min)`,
        qty: 1,
        rate: s.price,
        amount: s.price,
      }));
      setBilledItems(
        itemsForBill.length > 0
          ? itemsForBill
          : [
              {
                description: uniqueServiceNames || "Spa Treatment",
                qty: 1,
                rate: totalPrice || 2200,
                amount: totalPrice || 2200,
              },
            ]
      );

      onSuccess();
      onOpenChange(false);
      setBillingBooking(createdBooking);
    } catch (err: any) {
      setError(err.message || "Failed to save client details");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="w-[95vw] max-w-[960px] sm:max-w-[960px] gap-0 overflow-hidden rounded-2xl border border-border bg-card p-0 shadow-2xl font-sans"
      >
        {/* Monochromatic Dark Header */}
        <div className="flex items-center justify-between bg-zinc-900 px-6 py-4 text-zinc-100">
          <div className="flex items-center gap-2.5">
            <UserPlus className="h-5 w-5 text-zinc-300" />
            <DialogTitle className="text-lg font-semibold tracking-tight text-zinc-100">
              Client Details
            </DialogTitle>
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

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="max-h-[82vh] overflow-y-auto p-6 sm:p-8 space-y-6">
          {/* Selected Summary Pill */}
          {selectedServices.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/30 px-4 py-2.5 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-foreground">Selected Treatments:</span>
                <span className="text-muted-foreground">{uniqueServiceNames}</span>
              </div>
              <span className="font-bold text-foreground">{formatCurrencyINR(totalPrice)}</span>
            </div>
          )}

          {/* 1. Client & Appointment Info (2-column layout) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Date */}
            <div className="space-y-1.5">
              <label htmlFor="clientDate" className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                Date <span className="text-red-500">*</span>
              </label>
              <input
                id="clientDate"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                placeholder="DD/MM/YYYY"
                required
                className="w-full h-11 px-3.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-zinc-800"
              />
            </div>

            {/* Time */}
            <div className="space-y-1.5">
              <label htmlFor="clientTime" className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                Time <span className="text-red-500">*</span>
              </label>
              <input
                id="clientTime"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="10:48 AM"
                required
                className="w-full h-11 px-3.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-zinc-800"
              />
            </div>

            {/* Customer Name */}
            <div className="space-y-1.5">
              <label htmlFor="clientName" className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <User className="h-3.5 w-3.5 text-muted-foreground" />
                Customer Name <span className="text-red-500">*</span>
              </label>
              <input
                id="clientName"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Enter customer name"
                required
                className="w-full h-11 px-3.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-zinc-800"
              />
            </div>

            {/* Age */}
            <div className="space-y-1.5">
              <label htmlFor="clientAge" className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <User className="h-3.5 w-3.5 text-muted-foreground" />
                Age
              </label>
              <input
                id="clientAge"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="Enter age"
                className="w-full h-11 px-3.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-zinc-800"
              />
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <label htmlFor="clientEmail" className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                Email
              </label>
              <input
                id="clientEmail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="customer@email.com"
                className="w-full h-11 px-3.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-zinc-800"
              />
            </div>

            {/* Phone */}
            <div className="space-y-1.5">
              <label htmlFor="clientPhone" className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                Phone <span className="text-red-500">*</span>
              </label>
              <input
                id="clientPhone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 234 567 8900"
                required
                className="w-full h-11 px-3.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-zinc-800"
              />
            </div>

            {/* Location (Full width) */}
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="clientLocation" className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                Location
              </label>
              <input
                id="clientLocation"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Enter location address"
                className="w-full h-11 px-3.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-zinc-800"
              />
            </div>

            {/* Loyalty Card No (Full width) */}
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="clientLoyalty" className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <CreditCard className="h-3.5 w-3.5 text-muted-foreground" />
                Loyalty Card No
              </label>
              <input
                id="clientLoyalty"
                value={loyaltyCardNo}
                onChange={(e) => setLoyaltyCardNo(e.target.value)}
                placeholder="Enter card number"
                className="w-full h-11 px-3.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-zinc-800"
              />
            </div>
          </div>

          <hr className="border-border" />

          {/* 2. Goals & Concerns */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-foreground">Goals & Concerns</h3>

            {/* Q1: Result wanted */}
            <div className="space-y-2">
              <p className="text-xs text-foreground font-medium">
                What result do you want from massage session(s)?
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {["Relaxation", "Aroma relax", "Stress relief", "Pain relief"].map((goal) => {
                  const checked = massageGoals.includes(goal);
                  return (
                    <label
                      key={goal}
                      className="flex items-center gap-2 text-xs text-foreground cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleGoal(goal)}
                        className="h-4 w-4 rounded border-border text-zinc-900 focus:ring-zinc-800 accent-zinc-900 cursor-pointer"
                      />
                      <span>{goal}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Q2: Specific body focus */}
            <div className="space-y-2 pt-1">
              <p className="text-xs text-foreground font-medium">
                Would you like us to focus more on any specific parts of the body?
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {["Head", "Neck", "Back", "Legs"].map((part) => {
                  const checked = bodyFocusAreas.includes(part);
                  return (
                    <label
                      key={part}
                      className="flex items-center gap-2 text-xs text-foreground cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleFocusArea(part)}
                        className="h-4 w-4 rounded border-border text-zinc-900 focus:ring-zinc-800 accent-zinc-900 cursor-pointer"
                      />
                      <span>{part}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          <hr className="border-border" />

          {/* 3. Health History */}
          <div className="space-y-3.5">
            <h3 className="text-sm font-bold text-foreground">Health History</h3>

            {[
              {
                id: "skinAllergy",
                label: "Are you allergic to any skin care products or oils?",
                value: skinAllergy,
                setter: setSkinAllergy,
              },
              {
                id: "isPregnant",
                label: "Are you pregnant?",
                value: isPregnant,
                setter: setIsPregnant,
              },
              {
                id: "cardiacProblems",
                label: "Do you have any cardiac / respiratory problems?",
                value: cardiacProblems,
                setter: setCardiacProblems,
              },
              {
                id: "recentSurgery",
                label: "Have you undergone surgery or recent accident?",
                value: recentSurgery,
                setter: setRecentSurgery,
              },
            ].map((q) => (
              <div
                key={q.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs py-1"
              >
                <span className="text-foreground font-medium">{q.label}</span>
                <div className="flex items-center gap-5">
                  <label className="flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={q.value === "Yes"}
                      onChange={() => q.setter(q.value === "Yes" ? null : "Yes")}
                      className="h-4 w-4 rounded border-border text-zinc-900 focus:ring-zinc-800 accent-zinc-900 cursor-pointer"
                    />
                    <span>Yes</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={q.value === "No"}
                      onChange={() => q.setter(q.value === "No" ? null : "No")}
                      className="h-4 w-4 rounded border-border text-zinc-900 focus:ring-zinc-800 accent-zinc-900 cursor-pointer"
                    />
                    <span>No</span>
                  </label>
                </div>
              </div>
            ))}
          </div>

          <hr className="border-border" />

          {/* 4. Lifestyle */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-foreground">Lifestyle</h3>

            {/* Q1: Reflection */}
            <div className="space-y-2">
              <p className="text-xs text-foreground font-medium">
                Which of the following most reflects your own life style?
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  "Lots of free time and enjoy spa services",
                  "Busy, but makes time for spa",
                ].map((opt) => (
                  <label
                    key={opt}
                    className="flex items-center gap-2 text-xs text-foreground cursor-pointer select-none"
                  >
                    <input
                      type="checkbox"
                      checked={lifestyleType === opt}
                      onChange={() =>
                        setLifestyleType(lifestyleType === opt ? null : opt)
                      }
                      className="h-4 w-4 rounded border-border text-zinc-900 focus:ring-zinc-800 accent-zinc-900 cursor-pointer"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Q2: Frequency */}
            <div className="space-y-2 pt-1">
              <p className="text-xs text-foreground font-medium">
                How often do you want your spa session?
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {["Every week", "Every 2 weeks", "Once/Month"].map((freq) => (
                  <label
                    key={freq}
                    className="flex items-center gap-2 text-xs text-foreground cursor-pointer select-none"
                  >
                    <input
                      type="checkbox"
                      checked={sessionFrequency === freq}
                      onChange={() =>
                        setSessionFrequency(sessionFrequency === freq ? null : freq)
                      }
                      className="h-4 w-4 rounded border-border text-zinc-900 focus:ring-zinc-800 accent-zinc-900 cursor-pointer"
                    />
                    <span>{freq}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <hr className="border-border" />

          {error && (
            <p className="text-xs text-destructive font-medium bg-destructive/10 p-2.5 rounded-lg">
              {error}
            </p>
          )}

          {/* 5. Save Button (Monochromatic Dark Full-Width) */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 font-semibold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-xs disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-white" />
                  <span>Saving Client...</span>
                </>
              ) : (
                "Save Client"
              )}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>

    {billingBooking && (
      <NewBillDialog
        open={!!billingBooking}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setBillingBooking(null);
            router.push("/bookings");
          }
        }}
        initialCustomerName={billingBooking.customerName}
        initialCustomerPhone={
          billingBooking.phone !== "-" ? billingBooking.phone : undefined
        }
        initialTherapist={billingBooking.therapist}
        initialBookingId={billingBooking.rawId}
        initialItems={billedItems}
        onInvoiceCreated={(invoice) => {
          // Invoice recorded in Supabase; user continues through Step 1 (QR/Pay) and Step 2 (Done)
        }}
      />
    )}
    </>
  );
}
