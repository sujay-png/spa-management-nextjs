"use client";

import { useState, useMemo, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Invoice,
  InvoiceItem,
  PaymentMethod,
  BillingSettings,
} from "@/models/types";
import { paymentsService } from "../actions/payments-actions";
import { supabase } from "@/lib/supabase-browser";
import { printA4Invoice, printA4GstInvoice } from "@/lib/invoice-printer";
import {
  buildInvoicePdf,
  shareInvoicePdfOnWhatsApp,
} from "@/lib/invoice-whatsapp";
import {
  Plus,
  Maximize2,
  Copy,
  Check,
  CheckCircle2,
  Printer,
  Receipt as ReceiptIcon,
  Send,
  Mail,
  ArrowRight,
  ArrowLeft,
  X,
  Store,
  Info,
  QrCode,
  Banknote,
  CreditCard,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface NewBillDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInvoiceCreated: (invoice: Invoice) => void;
  initialCustomerName?: string;
  initialCustomerPhone?: string;
  initialTherapist?: string;
  initialBookingId?: number;
  initialItems?: InvoiceItem[];
  initialInvoice?: Invoice;
  settings?: BillingSettings;
}

const EMPTY_ITEMS: InvoiceItem[] = [];

function formatINR(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function NewBillDialog({
  open,
  onOpenChange,
  onInvoiceCreated,
  initialCustomerName = "",
  initialCustomerPhone = "",
  initialTherapist = "",
  initialBookingId,
  initialItems = EMPTY_ITEMS,
  initialInvoice,
  settings,
}: NewBillDialogProps) {
  // 3-step checkout matching Flutter's checkout_dialog.dart:
  // Step 0: Bill
  // Step 1: Payment Collection (Dynamic UPI QR / Cash with quick notes & change / Card POS)
  // Step 2: Invoice Done (Print A4, Receipt 80mm, WhatsApp)
  const [step, setStep] = useState<0 | 1 | 2>(0);

  // Dynamic settings state
  const [currentSettings, setCurrentSettings] = useState<BillingSettings | undefined>(settings);

  // Customer & therapist state
  const [customerName, setCustomerName] = useState(initialCustomerName);
  const [customerPhone, setCustomerPhone] = useState(initialCustomerPhone);
  const [therapist, setTherapist] = useState(initialTherapist);

  // Line items state
  const [items, setItems] = useState<InvoiceItem[]>(
    initialItems.length > 0
      ? initialItems
      : [{ description: "", qty: 1, rate: 0, amount: 0 }]
  );

  const [discount, setDiscount] = useState<number>(0);
  const [gstOn, setGstOn] = useState<boolean>(true);
  const [method, setMethod] = useState<PaymentMethod>("UPI");

  // Step 1 (Collect) states
  const [cashReceived, setCashReceived] = useState<string>("");
  const [posRef, setPosRef] = useState<string>("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [showCustomerQr, setShowCustomerQr] = useState(false);
  const [showPrintChoice, setShowPrintChoice] = useState(false);
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [emailTo, setEmailTo] = useState("");
  const [emailSending, setEmailSending] = useState(false);
  const [emailFeedback, setEmailFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Step 1 (Draft unpaid invoice created when "Generate QR" is clicked) & Step 2 (Settled)
  const [invoice, setInvoice] = useState<Invoice | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch / sync billing settings
  useEffect(() => {
    if (settings) {
      setCurrentSettings(settings);
    } else if (open) {
      paymentsService
        .getBillingSettings()
        .then((s) => {
          if (s) setCurrentSettings(s);
        })
        .catch(() => {});
    }
  }, [open, settings]);

  // Reset form only when dialog opens
  useEffect(() => {
    if (open) {
      setStep(0);
      if (initialInvoice) {
        setCustomerName(initialInvoice.customerName || "");
        setCustomerPhone(initialInvoice.customerPhone || "");
        setTherapist(initialInvoice.therapist || "");
        setItems(
          initialInvoice.items && initialInvoice.items.length > 0
            ? initialInvoice.items
            : [{ description: "", qty: 1, rate: 0, amount: 0 }]
        );
        setDiscount(initialInvoice.discount || 0);
        setGstOn((initialInvoice.gstRate || 0) > 0);
        setMethod(initialInvoice.paymentMethod || "UPI");
        setInvoice(initialInvoice);
      } else {
        setCustomerName(initialCustomerName);
        setCustomerPhone(initialCustomerPhone);
        setTherapist(initialTherapist);
        setItems(
          initialItems && initialItems.length > 0
            ? initialItems
            : [{ description: "", qty: 1, rate: 0, amount: 0 }]
        );
        setDiscount(0);
        setMethod("UPI");
        setInvoice(null);
      }
      setPosRef("");
      setError(null);
      setShowCustomerQr(false);
      setShowPrintChoice(false);
      setShowEmailForm(false);
      setEmailTo("");
      setEmailFeedback(null);
    }
  }, [open, initialInvoice]);

  // Pre-fill customer email from Customers table when invoice is ready
  useEffect(() => {
    if (!open || !invoice || emailTo.trim()) return;
    let cancelled = false;

    async function lookupCustomerEmail() {
      if (!invoice) return;
      const phone = (invoice.customerPhone || "").trim();
      const name = (invoice.customerName || "").trim();
      const bRef = invoice.businessRef ?? currentSettings?.businessRef;

      try {
        if (phone && phone !== "-") {
          let q = supabase
            .from("Customers")
            .select("customer_email")
            .eq("customer_phone", phone);
          if (bRef) q = q.eq("business_ref", bRef);
          const { data } = await q.limit(1).maybeSingle();
          if (!cancelled && data?.customer_email) {
            setEmailTo(String(data.customer_email).trim());
            return;
          }
        }

        if (name && name !== "Guest Customer" && name !== "Customer") {
          let q = supabase
            .from("Customers")
            .select("customer_email")
            .ilike("customer_name", name);
          if (bRef) q = q.eq("business_ref", bRef);
          const { data } = await q.limit(1).maybeSingle();
          if (!cancelled && data?.customer_email) {
            setEmailTo(String(data.customer_email).trim());
          }
        }
      } catch {
        // Leave email input blank if lookup fails
      }
    }

    lookupCustomerEmail();
    return () => {
      cancelled = true;
    };
  }, [open, invoice, currentSettings?.businessRef, emailTo]);

  const businessName = currentSettings?.businessName || "Ira Luxury Spa";
  const upiId = currentSettings?.upiId || "7022865999@upi";
  const upiPayeeName = currentSettings?.upiPayeeName || businessName;
  const invoicePrefix = currentSettings?.invoicePrefix || "IRA";
  const hasUpi = Boolean(upiId && upiId.includes("@"));

  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      { description: "", qty: 1, rate: 0, amount: 0 },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleItemChange = (
    index: number,
    field: "description" | "qty" | "rate",
    val: string | number
  ) => {
    setItems((prev) => {
      const next = [...prev];
      const current = { ...next[index] };

      if (field === "description") {
        current.description = String(val);
      } else if (field === "qty") {
        current.qty = Math.max(1, Number(val) || 1);
        current.amount = current.qty * current.rate;
      } else if (field === "rate") {
        current.rate = Math.max(0, Number(val) || 0);
        current.amount = current.qty * current.rate;
      }

      next[index] = current;
      return next;
    });
  };

  // Math totals matching Flutter InvoiceTotals.compute
  const validItems = useMemo(
    () => items.filter((it) => it.description.trim() || it.rate > 0),
    [items]
  );
  const subtotal = validItems.reduce((s, it) => s + it.amount, 0);
  const taxable = Math.max(0, subtotal - discount);
  const defaultGst = currentSettings?.defaultGstRate || 18;
  const gstRate = gstOn ? defaultGst : 0;
  const gstAmount = Math.round(taxable * (gstRate / 100));
  const total = taxable + gstAmount;

  // Quick currency notes for cash collection matching Flutter
  const quickNotes = useMemo(() => {
    const list = new Set<number>();
    list.add(Math.ceil(total));
    [100, 200, 500, 1000, 2000].forEach((n) => {
      const v = Math.ceil(total / n) * n;
      if (v >= total) list.add(v);
    });
    return Array.from(list).sort((a, b) => a - b).slice(0, 4);
  }, [total]);

  const receivedAmount = parseFloat(cashReceived) || 0;
  const cashChange = receivedAmount - total;

  // Dynamic UPI URI matching Flutter buildUpiUri:
  // includes payee name, amount, and the generated invoiceNumber in transaction ref (tr=)
  const dynamicUpiUri = useMemo(() => {
    if (!upiId) return "";
    const invNo = invoice?.invoiceNumber || "INV";
    return `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
      upiPayeeName
    )}&am=${total}&cu=INR&tr=${encodeURIComponent(invNo)}&tn=${encodeURIComponent(
      `${businessName} ${invNo}`
    )}`;
  }, [upiId, upiPayeeName, total, invoice?.invoiceNumber, businessName]);

  // Advance from Step 0 to Step 1 matching Flutter _proceed()
  const handleProceed = async () => {
    if (total <= 0) {
      setError("Enter an amount greater than zero");
      return;
    }

    if (method === "UPI") {
      if (!hasUpi) {
        setError("Add your UPI ID in Billing Settings to generate a QR");
        return;
      }

      setError(null);
      setBusy(true);

      // Save as unpaid first: the invoice number goes into the QR (tr=)
      // so the credit can be matched, and if the customer leaves without
      // paying it shows up under "Unpaid" on the Payments page.
      try {
        const unpaidInvoice = await paymentsService.createInvoice({
          existingId: invoice?.id,
          invoicePrefix,
          startingInvoiceNumber: currentSettings?.startingInvoiceNumber || 945,
          customerName: customerName.trim() || "Walk-in Customer",
          customerPhone: customerPhone.trim() || undefined,
          therapist: therapist.trim() || undefined,
          items: validItems,
          discount,
          gstRate,
          paymentStatus: "unpaid",
          paymentMethod: "UPI",
          bookingId: initialBookingId,
        });

        setInvoice(unpaidInvoice);
        onInvoiceCreated(unpaidInvoice);
        setStep(1);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to generate invoice");
      } finally {
        setBusy(false);
      }
    } else {
      setError(null);
      setCashReceived(String(total));
      setStep(1);
    }
  };

  // Step 1: Save as Unpaid (Pay Later) matching Flutter
  const handlePayLater = async () => {
    if (method === "UPI" && invoice) {
      // Unpaid invoice is already created and registered in state and parent
      onOpenChange(false);
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const created = await paymentsService.createInvoice({
        existingId: invoice?.id,
        invoicePrefix,
        startingInvoiceNumber: currentSettings?.startingInvoiceNumber || 945,
        customerName: customerName.trim() || "Walk-in Customer",
        customerPhone: customerPhone.trim() || undefined,
        therapist: therapist.trim() || undefined,
        items: validItems,
        discount,
        gstRate,
        paymentStatus: "unpaid",
        paymentMethod: method,
        bookingId: initialBookingId,
      });
      setInvoice(created);
      onInvoiceCreated(created);
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to record invoice");
    } finally {
      setBusy(false);
    }
  };

  // Step 1: Confirm Payment Received matching Flutter _confirmPaid()
  const handleConfirmPaid = async () => {
    setBusy(true);
    setError(null);
    try {
      if (invoice) {
        // Invoice was already created (e.g. for UPI QR); mark it paid
        await paymentsService.markPaid(invoice.id, {
          method,
          reference: posRef.trim() || undefined,
          bookingId: initialBookingId || invoice.bookingId,
        });

        const settled: Invoice = {
          ...invoice,
          paymentStatus: "paid",
          paymentMethod: method,
          paymentRef: posRef.trim() || undefined,
          paidAt: new Date().toISOString(),
        };

        setInvoice(settled);
        onInvoiceCreated(settled);
      } else {
        // Direct cash/card: create paid invoice immediately
        const created = await paymentsService.createInvoice({
          invoicePrefix,
          startingInvoiceNumber: currentSettings?.startingInvoiceNumber || 945,
          customerName: customerName.trim() || "Walk-in Customer",
          customerPhone: customerPhone.trim() || undefined,
          therapist: therapist.trim() || undefined,
          items: validItems,
          discount,
          gstRate,
          paymentStatus: "paid",
          paymentMethod: method,
          notes: posRef.trim() ? `Ref: ${posRef.trim()}` : undefined,
          bookingId: initialBookingId,
        });

        setInvoice(created);
        onInvoiceCreated(created);
      }

      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to settle bill");
    } finally {
      setBusy(false);
    }
  };

  const handleWhatsApp = async () => {
    if (!invoice) return;
    await shareInvoicePdfOnWhatsApp(invoice, currentSettings);
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoice) return;
    const recipient = emailTo.trim();
    if (!recipient) {
      setEmailFeedback({
        type: "error",
        message: "Please enter the customer's email address.",
      });
      return;
    }

    setEmailSending(true);
    setEmailFeedback(null);
    try {
      const { doc, fileName } = buildInvoicePdf(invoice, currentSettings);
      const dataUri = doc.output("datauristring");
      const pdfBase64 = dataUri.split(",")[1] || "";

      const res = await fetch("/api/invoices/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: recipient,
          subject: `Invoice ${invoice.invoiceNumber} from ${businessName}`,
          text: `Hi ${invoice.customerName || "Guest"},\n\nThank you for visiting ${businessName}. Please find your invoice ${invoice.invoiceNumber} (${formatINR(invoice.total)}) attached as a PDF.\n\nWarm regards,\n${businessName}`,
          fileName,
          pdfBase64,
          businessName,
          customerName: invoice.customerName || "Guest",
          invoiceNumber: invoice.invoiceNumber,
          dateStr: invoice.createdAt
            ? new Date(invoice.createdAt).toLocaleDateString("en-IN")
            : new Date().toLocaleDateString("en-IN"),
          totalFormatted: formatINR(invoice.total),
          paymentStatus: invoice.paymentStatus,
          paymentMethod: invoice.paymentMethod,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Failed to send invoice email.");
      }

      setEmailFeedback({
        type: "success",
        message: `Invoice PDF sent to ${recipient}.`,
      });
    } catch (err) {
      setEmailFeedback({
        type: "error",
        message:
          err instanceof Error ? err.message : "Failed to send invoice email.",
      });
    } finally {
      setEmailSending(false);
    }
  };

  // Print A4 (With or Without GST) or Thermal 80mm receipt
  const handlePrint = (paper: "a4" | "a4-gst" | "thermal80") => {
    if (!invoice) return;
    if (paper === "a4") {
      printA4Invoice(invoice, currentSettings);
      setShowPrintChoice(false);
      return;
    }
    if (paper === "a4-gst") {
      printA4GstInvoice(invoice, currentSettings);
      setShowPrintChoice(false);
      return;
    }
    const isThermal = paper === "thermal80";
    const dateFormatted = invoice.createdAt
      ? new Date(invoice.createdAt).toLocaleString("en-IN")
      : "";

    const itemsHtml = invoice.items
      .map(
        (it) => `
      <div style="display: flex; justify-content: space-between; margin-bottom: 4px; font-size: ${isThermal ? "12px" : "13px"};">
        <div style="max-width: 65%;">
          <div>${it.description}</div>
          ${it.qty > 1 ? `<div style="font-size: 10px; color: #666;">Qty: ${it.qty} × ₹${it.rate}</div>` : ""}
        </div>
        <div style="font-weight: 600;">₹${it.amount}</div>
      </div>
    `
      )
      .join("");

    const printHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>${invoice.invoiceNumber} - ${businessName}</title>
          <style>
            @page {
              size: ${isThermal ? "80mm auto" : "A4 portrait"};
              margin: ${isThermal ? "5mm" : "15mm"};
            }
            body {
              font-family: ${isThermal ? "monospace" : "-apple-system, sans-serif"};
              margin: 0;
              padding: ${isThermal ? "10px" : "20px"};
              color: #000;
              background: #fff;
            }
            .header { text-align: center; border-bottom: 1px dashed #ccc; padding-bottom: 12px; margin-bottom: 12px; }
            .biz-name { font-size: ${isThermal ? "16px" : "22px"}; font-weight: bold; }
            .biz-sub { font-size: ${isThermal ? "10px" : "12px"}; color: #555; margin-top: 2px; }
            .inv-meta { margin-bottom: 12px; font-size: ${isThermal ? "11px" : "12px"}; line-height: 1.4; }
            .items { border-bottom: 1px dashed #ccc; padding-bottom: 10px; margin-bottom: 10px; }
            .totals { font-size: ${isThermal ? "12px" : "13px"}; }
            .totals-row { display: flex; justify-content: space-between; margin-bottom: 3px; }
            .grand-total { font-size: ${isThermal ? "14px" : "16px"}; font-weight: bold; border-top: 1px solid #000; padding-top: 5px; margin-top: 5px; }
            .footer { text-align: center; margin-top: 20px; font-size: ${isThermal ? "10px" : "11px"}; color: #777; border-top: 1px dashed #ccc; padding-top: 8px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="biz-name">${businessName}</div>
            ${currentSettings?.address ? `<div class="biz-sub">${currentSettings.address}</div>` : ""}
            ${currentSettings?.phone ? `<div class="biz-sub">Tel: ${currentSettings.phone}</div>` : ""}
            ${currentSettings?.gstin ? `<div class="biz-sub">GSTIN: ${currentSettings.gstin}</div>` : ""}
          </div>

          <div class="inv-meta">
            <div><strong>Invoice:</strong> ${invoice.invoiceNumber}</div>
            <div><strong>Date:</strong> ${dateFormatted}</div>
            <div><strong>Customer:</strong> ${invoice.customerName || "Walk-in Guest"}</div>
            ${invoice.customerPhone ? `<div><strong>Phone:</strong> ${invoice.customerPhone}</div>` : ""}
            <div><strong>Status:</strong> ${invoice.paymentStatus.toUpperCase()} (${invoice.paymentMethod || "UPI"})</div>
          </div>

          <div class="items">
            ${itemsHtml}
          </div>

          <div class="totals">
            <div class="totals-row">
              <span>Subtotal:</span>
              <span>₹${invoice.subtotal}</span>
            </div>
            ${invoice.discount ? `<div class="totals-row"><span>Discount:</span><span>-₹${invoice.discount}</span></div>` : ""}
            ${invoice.gstRate ? `
              <div class="totals-row"><span>CGST (${invoice.gstRate / 2}%):</span><span>₹${invoice.cgst || 0}</span></div>
              <div class="totals-row"><span>SGST (${invoice.gstRate / 2}%):</span><span>₹${invoice.sgst || 0}</span></div>
            ` : ""}
            <div class="totals-row grand-total">
              <span>Total:</span>
              <span>₹${invoice.total}</span>
            </div>
          </div>

          <div class="footer">
            ${currentSettings?.footerNote || "Thank you for visiting! We look forward to seeing you again."}
          </div>

          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            };
          </script>
        </body>
      </html>
    `;

    const printWin = window.open("", "_blank", "width=600,height=700");
    if (printWin) {
      printWin.document.open();
      printWin.document.write(printHtml);
      printWin.document.close();
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="!max-w-[1000px] !w-[96vw] sm:!max-w-[1000px] p-0 overflow-hidden bg-card border-border text-foreground shadow-2xl rounded-2xl">
          {/* Header */}
          <DialogHeader className="p-6 pb-4 border-b border-border bg-card">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl border border-border bg-secondary/50 text-foreground">
                  <Store className="w-5 h-5" />
                </div>
                <div>
                  <DialogTitle className="text-lg font-heading font-semibold text-foreground">
                    {step === 0 && "New Bill / Checkout"}
                    {step === 1 && (method === "UPI" ? "Collect UPI Payment" : method === "Cash" ? "Collect Cash" : "Card Payment")}
                    {step === 2 && "Invoice Settled"}
                  </DialogTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {step === 0 && "Generate a tax invoice receipt and record payment status"}
                    {step === 1 && "Confirm receipt before closing or marking bill paid"}
                    {step === 2 && "Payment recorded successfully. Share or print receipt."}
                  </p>
                </div>
              </div>

              {/* Step indicator */}
              <div className="flex items-center gap-2">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className={`h-2 rounded-full transition-all ${
                      step === i
                        ? "w-8 bg-foreground"
                        : step > i
                        ? "w-2 bg-foreground/60"
                        : "w-2 bg-muted"
                    }`}
                  />
                ))}
              </div>
            </div>
          </DialogHeader>

          {/* STEP 0: BILL CREATION */}
          {step === 0 && (
            <div className="p-6 space-y-6 max-h-[78vh] overflow-y-auto">
              {/* UPI Missing Warning Banner if user selected UPI */}
              {method === "UPI" && !hasUpi && (
                <div className="flex items-center gap-3 p-3.5 rounded-xl border border-border bg-secondary text-foreground text-xs">
                  <Info className="w-4 h-4 shrink-0 text-muted-foreground" />
                  <div className="flex-1">
                    <p className="font-semibold">UPI ID not configured</p>
                    <p className="text-[11px] text-muted-foreground">
                      Set up your UPI ID once in Billing Settings to generate QR codes with the amount pre-filled.
                    </p>
                  </div>
                </div>
              )}

              {/* Customer Info Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-foreground">Customer Name</label>
                  <input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Rahul Sharma"
                    className="w-full h-10 px-3 mt-1 rounded-xl border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-foreground">Phone Number</label>
                  <input
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91..."
                    className="w-full h-10 px-3 mt-1 rounded-xl border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
                  />
                </div>
              </div>

              {/* Line Items Table */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-foreground uppercase tracking-wider">
                    Invoice Items
                  </label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleAddItem}
                    className="h-8 px-2.5 text-xs text-foreground hover:bg-secondary font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" /> Add Item
                  </Button>
                </div>

                <div className="space-y-2 border border-border rounded-xl p-3 bg-secondary/20">
                  {items.map((r, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <div className="flex-1">
                        <input
                          value={r.description}
                          onChange={(e) => handleItemChange(i, "description", e.target.value)}
                          placeholder="Service / Product name"
                          className="w-full h-10 px-3 rounded-lg border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
                        />
                      </div>

                      <div className="w-20">
                        <input
                          type="number"
                          min={1}
                          value={r.qty}
                          onChange={(e) => handleItemChange(i, "qty", e.target.value)}
                          placeholder="Qty"
                          className="w-full h-10 px-2 text-center rounded-lg border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
                        />
                      </div>

                      <div className="w-32">
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">₹</span>
                          <input
                            type="number"
                            value={r.rate || ""}
                            onChange={(e) => handleItemChange(i, "rate", e.target.value)}
                            placeholder="Price"
                            className="w-full h-10 pl-7 pr-3 rounded-lg border border-border bg-background text-xs text-foreground text-right focus:outline-none focus:ring-1 focus:ring-foreground"
                          />
                        </div>
                      </div>

                      <div className="w-24 text-right font-bold text-xs text-foreground">
                        {formatINR(r.amount)}
                      </div>

                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(i)}
                          className="p-1.5 text-muted-foreground hover:text-foreground rounded-md cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <hr className="border-border" />

              {/* Discount + GST Toggle + Method Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 items-center">
                    <div>
                      <label className="text-xs font-semibold text-foreground">Discount (₹)</label>
                      <div className="relative mt-1">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">₹</span>
                        <input
                          type="number"
                          min={0}
                          value={discount || ""}
                          onChange={(e) => setDiscount(Number(e.target.value) || 0)}
                          placeholder="0"
                          className="w-full h-10 pl-7 pr-3 rounded-xl border border-border bg-background text-xs text-foreground"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-foreground">GST ({defaultGst}%)</label>
                      <button
                        type="button"
                        onClick={() => setGstOn(!gstOn)}
                        className={`w-full h-10 px-3.5 rounded-xl border text-xs font-semibold transition-all flex items-center justify-between cursor-pointer mt-1 ${
                          gstOn
                            ? "bg-foreground text-background border-foreground"
                            : "bg-secondary text-foreground border-border"
                        }`}
                      >
                        <span>GST {defaultGst}%</span>
                        <span>{gstOn ? "ON" : "OFF"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Payment Method Cards */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Payment Method</label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: "UPI", label: "UPI", icon: QrCode, sub: "Dynamic QR" },
                        { id: "Cash", label: "Cash", icon: Banknote, sub: "Counter" },
                        { id: "Card", label: "Card", icon: CreditCard, sub: "POS machine" },
                      ].map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setMethod(m.id as PaymentMethod)}
                          className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                            method === m.id
                              ? "bg-foreground text-background border-foreground shadow-2xs"
                              : "bg-card text-foreground border-border hover:bg-secondary/60"
                          }`}
                        >
                          <m.icon className="w-5 h-5 mx-auto mb-1" />
                          <p className="text-xs font-bold">{m.label}</p>
                          <p className="text-[10px] opacity-70">{m.sub}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Totals Summary Card matching Flutter */}
                <div className="rounded-xl border border-border bg-card p-4 space-y-2 text-xs shadow-2xs">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal</span>
                    <span>{formatINR(subtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-muted-foreground">
                      <span>Discount</span>
                      <span>-{formatINR(discount)}</span>
                    </div>
                  )}
                  {gstOn && (
                    <>
                      <div className="flex justify-between text-muted-foreground">
                        <span>Taxable value</span>
                        <span>{formatINR(taxable)}</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>CGST ({defaultGst / 2}%)</span>
                        <span>{formatINR(gstAmount / 2)}</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>SGST ({defaultGst / 2}%)</span>
                        <span>{formatINR(gstAmount / 2)}</span>
                      </div>
                    </>
                  )}
                  <hr className="border-border my-2" />
                  <div className="flex justify-between items-center pt-1 text-base font-bold text-foreground">
                    <span>Total Payable</span>
                    <span className="text-xl font-extrabold">{formatINR(total)}</span>
                  </div>
                </div>
              </div>

              {error && (
                <p className="text-xs text-foreground font-medium bg-secondary p-3 rounded-xl border border-border">
                  {error}
                </p>
              )}

              {/* Footer Buttons */}
              <div className="flex justify-between items-center pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  className="h-10 px-5 rounded-xl border-border bg-card text-foreground hover:bg-secondary text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleProceed}
                  disabled={busy}
                  className="h-10 px-6 rounded-xl bg-foreground text-background hover:bg-foreground/90 text-xs font-semibold shadow-2xs"
                >
                  {busy ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : method === "UPI" ? (
                    "Generate QR"
                  ) : (
                    "Continue"
                  )}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </div>
          )}

          {/* STEP 1: PAYMENT COLLECTION (DYNAMIC QR / CASH CHANGE / CARD POS) */}
          {step === 1 && (
            <div className="p-6 sm:p-8 space-y-5 text-sm max-h-[78vh] overflow-y-auto">
              {/* UPI Dynamic QR View matching Flutter and User Screenshot */}
              {method === "UPI" && (
                <div className="max-w-md mx-auto space-y-4">
                  {/* Amount Hero */}
                  <div className="text-center space-y-0.5">
                    <p className="text-xs text-muted-foreground font-medium">
                      Ask the customer to scan & pay
                    </p>
                    <p className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
                      {formatINR(total)}
                    </p>
                    {invoice?.invoiceNumber && (
                      <p className="text-xs font-mono font-bold text-muted-foreground mt-0.5">
                        {invoice.invoiceNumber}
                      </p>
                    )}
                  </div>

                  {/* QR Box */}
                  <div className="flex flex-col items-center justify-center p-4 rounded-2xl border border-border bg-card shadow-xs space-y-3">
                    <div className="p-3 bg-white rounded-2xl border border-border shadow-xs">
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=4&data=${encodeURIComponent(
                          dynamicUpiUri
                        )}`}
                        alt="Dynamic UPI QR"
                        className="w-48 h-48 sm:w-52 sm:h-52 object-contain"
                      />
                    </div>

                    <div className="text-center space-y-0.5">
                      <p className="text-sm font-semibold text-foreground">
                        Pay to {upiPayeeName}
                      </p>
                      <p className="text-xs text-muted-foreground font-mono">{upiId}</p>
                      <p className="text-[11px] text-muted-foreground pt-0.5">
                        GPay • PhonePe • Paytm • BHIM • any UPI app
                      </p>
                    </div>

                    {/* Action buttons: Show to customer & Copy pay link */}
                    <div className="flex items-center gap-2 pt-1 w-full justify-center">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setShowCustomerQr(true)}
                        className="h-9 px-3.5 rounded-xl border-border bg-card text-foreground hover:bg-secondary text-xs font-medium"
                      >
                        <Maximize2 className="w-3.5 h-3.5 mr-1.5" />
                        Show to customer
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (dynamicUpiUri) {
                            navigator.clipboard.writeText(dynamicUpiUri);
                            setCopiedLink(true);
                            setTimeout(() => setCopiedLink(false), 2000);
                          }
                        }}
                        className="h-9 px-3.5 rounded-xl border-border bg-card text-foreground hover:bg-secondary text-xs font-medium"
                      >
                        {copiedLink ? (
                          <Check className="w-3.5 h-3.5 mr-1.5 text-foreground" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 mr-1.5" />
                        )}
                        {copiedLink ? "Link copied" : "Copy pay link"}
                      </Button>
                    </div>

                    {/* UPI UTR reference input */}
                    <div className="w-full pt-1">
                      <input
                        value={posRef}
                        onChange={(e) => setPosRef(e.target.value)}
                        placeholder="UPI reference / UTR (optional)"
                        className="w-full h-10 px-3.5 rounded-xl border border-border bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
                      />
                    </div>

                    {/* Soundbox notification banner matching screenshot */}
                    <div className="w-full flex items-start gap-2.5 p-3 rounded-xl border border-amber-500/20 bg-amber-500/10 text-[11px] text-foreground text-left">
                      <Info className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                      <span>
                        Confirm the credit on your UPI app or soundbox before tapping &quot;Payment received&quot;.
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Cash Collection matching Flutter */}
              {method === "Cash" && (
                <div className="p-6 rounded-2xl border border-border bg-card shadow-2xs space-y-4 max-w-md mx-auto">
                  <div className="text-center space-y-1">
                    <p className="text-xs text-muted-foreground uppercase font-semibold">Collect Cash</p>
                    <p className="text-3xl font-extrabold text-foreground">{formatINR(total)}</p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Cash received</label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">₹</span>
                      <input
                        type="number"
                        value={cashReceived}
                        onChange={(e) => setCashReceived(e.target.value)}
                        className="w-full h-11 pl-8 pr-3 rounded-xl border border-border bg-background text-base font-bold text-foreground"
                        placeholder="0"
                      />
                    </div>
                  </div>

                  {/* Quick notes */}
                  <div className="flex flex-wrap gap-2">
                    {quickNotes.map((note) => (
                      <button
                        key={note}
                        type="button"
                        onClick={() => setCashReceived(String(note))}
                        className="px-3 py-1.5 rounded-lg border border-border bg-secondary hover:bg-secondary/70 text-xs font-semibold text-foreground cursor-pointer"
                      >
                        ₹{note}
                      </button>
                    ))}
                  </div>

                  {receivedAmount > 0 && (
                    <div
                      className={`p-3.5 rounded-xl border text-xs font-bold text-center ${
                        cashChange >= 0
                          ? "bg-secondary border-border text-foreground"
                          : "bg-muted text-muted-foreground border-border"
                      }`}
                    >
                      {cashChange >= 0
                        ? `Return change: ${formatINR(cashChange)}`
                        : `Short by: ${formatINR(Math.abs(cashChange))}`}
                    </div>
                  )}
                </div>
              )}

              {/* Card Machine Reference View matching Flutter */}
              {method === "Card" && (
                <div className="p-6 rounded-2xl border border-border bg-card shadow-2xs space-y-4 max-w-md mx-auto">
                  <div className="text-center space-y-1">
                    <p className="text-xs text-muted-foreground uppercase font-semibold">Charge on card machine</p>
                    <p className="text-3xl font-extrabold text-foreground">{formatINR(total)}</p>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">
                      Approval code / last 4 digits (optional)
                    </label>
                    <input
                      value={posRef}
                      onChange={(e) => setPosRef(e.target.value)}
                      placeholder="e.g. 128492"
                      className="w-full h-10 px-3.5 rounded-xl border border-border bg-background text-xs text-foreground"
                    />
                  </div>
                </div>
              )}

              {error && (
                <p className="text-xs text-foreground font-medium bg-secondary p-3 rounded-xl border border-border max-w-md mx-auto">
                  {error}
                </p>
              )}

              {/* Step 1 Footer Buttons matching screenshot: "← Edit bill" on left, "Pay later" and "Payment received" on right */}
              <div className="flex justify-between items-center pt-2 max-w-md mx-auto">
                <button
                  type="button"
                  onClick={() => setStep(0)}
                  disabled={busy}
                  className="text-xs font-medium text-muted-foreground hover:text-foreground flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Edit bill
                </button>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handlePayLater}
                    disabled={busy}
                    className="h-10 px-4 sm:px-5 rounded-xl border-border bg-card text-foreground hover:bg-secondary text-xs font-medium"
                  >
                    Pay later
                  </Button>
                  <Button
                    type="button"
                    onClick={handleConfirmPaid}
                    disabled={busy}
                    className="h-10 px-5 sm:px-6 rounded-xl bg-foreground text-background hover:bg-foreground/90 text-xs font-semibold shadow-2xs"
                  >
                    {busy ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-1.5" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 mr-1.5" />
                    )}
                    Payment received
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: INVOICE SETTLED (PRINT A4, THERMAL 80MM, WHATSAPP) */}
          {step === 2 && invoice && (
            <div className="p-8 space-y-6 text-center max-h-[75vh] overflow-y-auto max-w-lg mx-auto">
              <div className="w-16 h-16 rounded-full bg-secondary border border-border flex items-center justify-center mx-auto text-foreground">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div className="space-y-1">
                <h3 className="text-2xl font-bold text-foreground">
                  {invoice.paymentStatus === "paid" ? "Payment received" : "Invoice created"}
                </h3>
                <p className="text-sm text-muted-foreground font-medium">
                  {formatINR(invoice.total)} • {invoice.paymentMethod || "UPI"}
                  {invoice.paidAt ? ` • ${new Date(invoice.paidAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : ""}
                </p>
                <p className="text-xs font-bold text-foreground font-mono mt-1">
                  {invoice.invoiceNumber}
                </p>
              </div>

              {/* Action Suite matching Flutter invoice_actions.dart */}
              <div className={`grid ${invoice.paymentStatus === "paid" ? "grid-cols-2" : "grid-cols-1"} gap-2.5 pt-2`}>
                {invoice.paymentStatus === "paid" && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowPrintChoice((prev) => !prev)}
                    className="h-10 rounded-xl border-border bg-card text-foreground hover:bg-secondary text-xs font-semibold"
                  >
                    <Printer className="w-4 h-4 mr-1.5" /> Print Bill
                  </Button>
                )}
                {/* <Button
                  type="button"
                  variant="outline"
                  onClick={() => handlePrint("thermal80")}
                  className="h-10 rounded-xl border-border bg-card text-foreground hover:bg-secondary text-xs font-semibold"
                >
                  <ReceiptIcon className="w-4 h-4 mr-1.5" /> Receipt 80mm
                </Button> */}
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleWhatsApp}
                  className="h-10 rounded-xl border-border bg-card text-foreground hover:bg-secondary text-xs font-semibold"
                >
                  <Send className="w-4 h-4 mr-1.5 text-emerald-600" /> WhatsApp
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowEmailForm((prev) => !prev);
                    setEmailFeedback(null);
                  }}
                  className="h-10 rounded-xl border-border bg-card text-foreground hover:bg-secondary text-xs font-semibold"
                >
                  <Mail className="w-4 h-4 mr-1.5" /> Email
                </Button>
              </div>

              {showEmailForm && (
                <form
                  onSubmit={handleSendEmail}
                  className="p-3.5 rounded-xl border border-border bg-secondary/40 space-y-2.5 text-left"
                >
                  <p className="text-xs font-semibold text-foreground">
                    Email Invoice PDF
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="email"
                      required
                      value={emailTo}
                      onChange={(e) => setEmailTo(e.target.value)}
                      placeholder="customer@example.com"
                      className="flex-1 h-9 rounded-lg border border-border bg-card px-3 text-xs text-foreground outline-none focus:border-foreground/40"
                    />
                    <Button
                      type="submit"
                      disabled={emailSending}
                      className="h-9 px-4 rounded-lg bg-foreground text-background hover:bg-foreground/90 text-xs font-semibold"
                    >
                      {emailSending ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                          Sending...
                        </>
                      ) : (
                        "Send PDF"
                      )}
                    </Button>
                  </div>
                  {emailFeedback && (
                    <p
                      className={`text-xs ${
                        emailFeedback.type === "success"
                          ? "text-emerald-600"
                          : "text-destructive"
                      }`}
                    >
                      {emailFeedback.message}
                    </p>
                  )}
                </form>
              )}

              {showPrintChoice && invoice.paymentStatus === "paid" && (
                <div className="p-3.5 rounded-xl border border-border bg-secondary/40 space-y-2.5 text-left">
                  <p className="text-xs font-semibold text-foreground text-center">
                    Choose Bill Format
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      onClick={() => handlePrint("a4-gst")}
                      className="h-9 rounded-lg bg-foreground text-background hover:bg-foreground/90 text-xs font-semibold"
                    >
                      With GST Bill
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handlePrint("a4")}
                      className="h-9 rounded-lg border-border bg-card text-foreground hover:bg-secondary text-xs font-semibold"
                    >
                      Without GST Bill
                    </Button>
                  </div>
                </div>
              )}

              <div className="flex justify-between items-center pt-4 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep(0)}
                  className="h-10 px-5 rounded-xl border-border bg-card text-foreground hover:bg-secondary text-xs"
                >
                  Edit bill
                </Button>
                <Button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="h-10 px-6 rounded-xl bg-foreground text-background hover:bg-foreground/90 text-xs font-semibold"
                >
                  Done
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* FULL-SCREEN CUSTOMER QR VIEW MODAL matching Flutter showCustomerQrView */}
      {showCustomerQr && (
        <Dialog open={showCustomerQr} onOpenChange={setShowCustomerQr}>
          <DialogContent className="!max-w-[440px] !w-[92vw] sm:!max-w-[440px] p-6 text-center bg-card border-border text-foreground shadow-2xl rounded-3xl">
            <div className="space-y-4">
              <div>
                <p className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">
                  {businessName}
                </p>
                <p className="text-4xl font-extrabold text-foreground mt-1">
                  {formatINR(total)}
                </p>
                {invoice?.invoiceNumber && (
                  <p className="text-xs text-muted-foreground font-mono mt-0.5">
                    {invoice.invoiceNumber}
                  </p>
                )}
              </div>

              <div className="p-4 bg-white rounded-2xl border border-border shadow-md inline-block mx-auto">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=4&data=${encodeURIComponent(
                    dynamicUpiUri
                  )}`}
                  alt="Customer UPI QR"
                  className="w-56 h-56 object-contain"
                />
              </div>

              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  Pay to {upiPayeeName}
                </p>
                <p className="text-xs text-muted-foreground font-mono">{upiId}</p>
                <p className="text-xs text-muted-foreground">Scan with any UPI app</p>
              </div>

              <Button
                type="button"
                onClick={() => setShowCustomerQr(false)}
                className="w-full h-10 rounded-xl bg-foreground text-background hover:bg-foreground/90 text-xs font-semibold"
              >
                Close QR
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
