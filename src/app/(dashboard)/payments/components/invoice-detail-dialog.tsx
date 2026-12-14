"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Printer,
  Receipt,
  Send,
  Mail,
  Loader2,
  Ban,
  CheckCircle2,
  Clock,
  User,
  Phone,
  Sparkles,
} from "lucide-react";
import { Invoice, BillingSettings } from "@/models/types";
import { paymentsService } from "../actions/payments-actions";
import { printA4Invoice, printA4GstInvoice } from "@/lib/invoice-printer";
import {
  buildInvoicePdf,
  lookupCustomerContact,
  shareInvoicePdfOnWhatsApp,
} from "@/lib/invoice-whatsapp";
import { useErrorAlert } from "@/components/shared/error-alert-provider";

interface InvoiceDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoice: Invoice | null;
  settings?: BillingSettings;
  onInvoiceVoided?: (invoiceId: string) => void;
}

export function InvoiceDetailDialog({
  open,
  onOpenChange,
  invoice,
  settings,
  onInvoiceVoided,
}: InvoiceDetailDialogProps) {
  const { confirm } = useErrorAlert();
  const [currentSettings, setCurrentSettings] = useState<BillingSettings | undefined>(settings);
  const [isVoiding, setIsVoiding] = useState(false);
  const [showPrintChoice, setShowPrintChoice] = useState(false);
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [emailTo, setEmailTo] = useState("");
  const [resolvedPhone, setResolvedPhone] = useState("");
  const [emailSending, setEmailSending] = useState(false);
  const [emailFeedback, setEmailFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    if (settings) setCurrentSettings(settings);
    if (!open) return;
    let cancelled = false;
    paymentsService
      .getBillingSettings()
      .then((s) => {
        if (!cancelled && s) setCurrentSettings(s);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open, settings]);

  useEffect(() => {
    if (!open || !invoice) return;
    let cancelled = false;
    setEmailTo("");
    setResolvedPhone("");
    setShowEmailForm(false);
    setEmailFeedback(null);

    lookupCustomerContact({
      customerName: invoice.customerName,
      customerPhone: invoice.customerPhone,
      businessRef: invoice.businessRef ?? currentSettings?.businessRef,
    }).then((contact) => {
      if (cancelled) return;
      if (contact.email) setEmailTo(contact.email);
      if (contact.phone) setResolvedPhone(contact.phone);
    });

    return () => {
      cancelled = true;
    };
  }, [open, invoice, currentSettings?.businessRef]);

  if (!invoice) return null;

  const businessName = currentSettings?.businessName || "Ira Luxury Spa";
  const address = currentSettings?.address || "";
  const phone = currentSettings?.phone || "";
  const gstin = currentSettings?.gstin || "";
  const upiId = currentSettings?.upiId || "";

  const handleWhatsAppShare = async () => {
    const targetInvoice =
      resolvedPhone && (!invoice.customerPhone || invoice.customerPhone === "-")
        ? { ...invoice, customerPhone: resolvedPhone }
        : invoice;
    await shareInvoicePdfOnWhatsApp(targetInvoice, currentSettings);
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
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
      const { doc, fileName } = await buildInvoicePdf(invoice, currentSettings);
      const dataUri = doc.output("datauristring");
      const pdfBase64 = dataUri.split(",")[1] || "";

      const res = await fetch("/api/invoices/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: recipient,
          subject: `Invoice ${invoice.invoiceNumber} from ${businessName}`,
          text: `Hi ${invoice.customerName || "Guest"},\n\nThank you for visiting ${businessName}. Please find your invoice ${invoice.invoiceNumber} (₹${invoice.total.toLocaleString("en-IN")}) attached as a PDF.\n\nWarm regards,\n${businessName}`,
          fileName,
          pdfBase64,
          businessName,
          customerName: invoice.customerName || "Guest",
          invoiceNumber: invoice.invoiceNumber,
          dateStr: invoice.createdAt
            ? new Date(invoice.createdAt).toLocaleDateString("en-IN")
            : new Date().toLocaleDateString("en-IN"),
          totalFormatted: `₹${invoice.total.toLocaleString("en-IN")}`,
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
  const handlePrintReceipt = (paperType: "a4" | "a4-gst" | "thermal80") => {
    if (paperType === "a4") {
      printA4Invoice(invoice, currentSettings);
      setShowPrintChoice(false);
      return;
    }
    if (paperType === "a4-gst") {
      printA4GstInvoice(invoice, currentSettings);
      setShowPrintChoice(false);
      return;
    }

    const isThermal = paperType === "thermal80";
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
              color: #000;
              margin: 0;
              padding: 0;
              max-width: ${isThermal ? "70mm" : "100%"};
            }
            .header { text-align: center; border-bottom: 1px dashed #000; padding-bottom: 8px; margin-bottom: 8px; }
            .biz-name { font-size: ${isThermal ? "16px" : "20px"}; font-weight: bold; }
            .info-line { font-size: ${isThermal ? "11px" : "12px"}; margin-top: 2px; }
            .divider { border-bottom: 1px dashed #000; margin: 8px 0; }
            .total-row { display: flex; justify-content: space-between; font-weight: bold; font-size: ${isThermal ? "14px" : "16px"}; margin-top: 6px; }
            .footer { text-align: center; font-size: 10px; margin-top: 14px; border-top: 1px dashed #000; padding-top: 6px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="biz-name">${businessName}</div>
            ${address ? `<div class="info-line">${address}</div>` : ""}
            ${phone ? `<div class="info-line">Ph: ${phone}</div>` : ""}
            ${gstin ? `<div class="info-line">GSTIN: ${gstin}</div>` : ""}
          </div>

          <div style="font-size: ${isThermal ? "11px" : "12px"};">
            <div><strong>Inv:</strong> ${invoice.invoiceNumber}</div>
            <div><strong>Date:</strong> ${dateFormatted}</div>
            <div><strong>Client:</strong> ${invoice.customerName} ${invoice.customerPhone ? `(${invoice.customerPhone})` : ""}</div>
            ${invoice.therapist ? `<div><strong>Therapist:</strong> ${invoice.therapist}</div>` : ""}
          </div>

          <div class="divider"></div>

          <div>${itemsHtml}</div>

          <div class="divider"></div>

          <div style="font-size: ${isThermal ? "11px" : "12px"};">
            <div style="display: flex; justify-content: space-between;">
              <span>Subtotal:</span><span>₹${invoice.subtotal}</span>
            </div>
            ${invoice.discount ? `<div style="display: flex; justify-content: space-between;"><span>Discount:</span><span>-₹${invoice.discount}</span></div>` : ""}
            ${invoice.cgst ? `<div style="display: flex; justify-content: space-between;"><span>CGST:</span><span>₹${invoice.cgst}</span></div>` : ""}
            ${invoice.sgst ? `<div style="display: flex; justify-content: space-between;"><span>SGST:</span><span>₹${invoice.sgst}</span></div>` : ""}
          </div>

          <div class="total-row">
            <span>Total:</span>
            <span>₹${invoice.total}</span>
          </div>

          <div style="font-size: ${isThermal ? "11px" : "12px"}; margin-top: 6px;">
            <div>Status: <strong>${invoice.paymentStatus.toUpperCase()}</strong> (${invoice.paymentMethod || "UPI"})</div>
          </div>

          <div class="footer">
            Thank you for visiting ${businessName}!
          </div>

          <script>
            window.onload = function() { window.print(); };
          </script>
        </body>
      </html>
    `;

    const w = window.open("", "_blank");
    if (w) {
      w.document.write(printHtml);
      w.document.close();
    }
  };

  const handleVoidInvoice = async () => {
    const confirmed = await confirm({
      title: "Void invoice",
      description: `Are you sure you want to void invoice ${invoice.invoiceNumber}? This will exclude it from settled revenue.`,
      confirmLabel: "Void",
    });
    if (!confirmed) return;

    setIsVoiding(true);
    try {
      invoice.paymentStatus = "void";
      if (onInvoiceVoided) onInvoiceVoided(invoice.id);
      onOpenChange(false);
    } finally {
      setIsVoiding(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="!max-w-[660px] !w-[95vw] sm:!max-w-[660px] p-0 overflow-hidden bg-card border-border text-foreground shadow-2xl rounded-2xl">
        <DialogHeader className="p-6 pb-4 border-b border-border bg-secondary/30">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <DialogTitle className="text-xl font-heading font-bold text-foreground">
                  {invoice.invoiceNumber}
                </DialogTitle>
                {invoice.paymentStatus === "paid" ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-secondary text-foreground border border-border">
                    <CheckCircle2 className="w-3 h-3 text-foreground" /> Paid
                  </span>
                ) : invoice.paymentStatus === "void" ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-muted text-muted-foreground border border-border">
                    <Ban className="w-3 h-3" /> Void
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-muted text-muted-foreground border border-border">
                    <Clock className="w-3 h-3" /> Unpaid
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {invoice.createdAt ? new Date(invoice.createdAt).toLocaleString("en-IN") : ""}
              </p>
            </div>
          </div>
        </DialogHeader>

        <div className="p-6 space-y-5 text-sm">
          {/* Customer & Therapist Details */}
          <div className="flex items-start justify-between p-3.5 rounded-xl border border-border bg-secondary/20">
            <div>
              <div className="flex items-center gap-1.5 font-semibold text-foreground">
                <User className="h-4 w-4 text-muted-foreground" />
                {invoice.customerName}
              </div>
              {invoice.customerPhone && (
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1">
                  <Phone className="h-3.5 w-3.5" />
                  {invoice.customerPhone}
                </div>
              )}
            </div>
            {invoice.therapist && (
              <div className="text-right">
                <span className="text-[10px] text-muted-foreground uppercase font-semibold">
                  Therapist
                </span>
                <p className="text-xs font-semibold text-foreground">{invoice.therapist}</p>
              </div>
            )}
          </div>

          {/* Items breakdown */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Services & Treatments
            </h4>
            <div className="divide-y divide-border border border-border rounded-xl overflow-hidden bg-card">
              {invoice.items.map((it, idx) => (
                <div key={idx} className="flex justify-between items-center p-3 text-xs">
                  <div>
                    <p className="font-semibold text-foreground">{it.description}</p>
                    {it.qty > 1 && (
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Qty: {it.qty} × ₹{it.rate}
                      </p>
                    )}
                  </div>
                  <span className="font-bold text-foreground">₹{it.amount.toLocaleString("en-IN")}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Totals math card */}
          <div className="p-4 rounded-xl border border-border bg-secondary/30 space-y-1.5 text-xs">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span>₹{invoice.subtotal.toLocaleString("en-IN")}</span>
            </div>
            {invoice.discount > 0 && (
              <div className="flex justify-between text-muted-foreground">
                <span>Discount</span>
                <span>-₹{invoice.discount.toLocaleString("en-IN")}</span>
              </div>
            )}
            {invoice.taxableAmount > 0 && (
              <div className="flex justify-between text-muted-foreground">
                <span>Taxable Value</span>
                <span>₹{invoice.taxableAmount.toLocaleString("en-IN")}</span>
              </div>
            )}
            {(invoice.cgst > 0 || invoice.sgst > 0) && (
              <div className="flex justify-between text-muted-foreground">
                <span>Output GST ({invoice.gstRate}%)</span>
                <span>₹{(invoice.cgst + invoice.sgst).toLocaleString("en-IN")}</span>
              </div>
            )}
            <hr className="border-border my-2" />
            <div className="flex justify-between items-center text-sm font-bold text-foreground">
              <span>Total Bill</span>
              <span className="text-base">₹{invoice.total.toLocaleString("en-IN")}</span>
            </div>
          </div>

          {/* Actions Suite */}
          <div className="pt-2 space-y-2.5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {invoice.paymentStatus === "paid" && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowPrintChoice((prev) => !prev)}
                  className="rounded-xl border-border bg-card text-foreground hover:bg-secondary text-xs h-9"
                >
                  <Printer className="w-3.5 h-3.5 mr-1.5" /> Print Bill
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={handleWhatsAppShare}
                className="rounded-xl border-border bg-card text-foreground hover:bg-secondary text-xs h-9"
              >
                <Send className="w-3.5 h-3.5 mr-1.5 text-emerald-600" /> WhatsApp
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setShowEmailForm((prev) => !prev);
                  setEmailFeedback(null);
                }}
                className="rounded-xl border-border bg-card text-foreground hover:bg-secondary text-xs h-9"
              >
                <Mail className="w-3.5 h-3.5 mr-1.5" /> Email
              </Button>
              {invoice.paymentStatus !== "void" && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleVoidInvoice}
                  disabled={isVoiding}
                  className="rounded-xl border-border bg-card text-muted-foreground hover:text-destructive hover:bg-destructive/10 text-xs h-9"
                >
                  <Ban className="w-3.5 h-3.5 mr-1.5" /> Void
                </Button>
              )}
            </div>

            {showEmailForm && (
              <form
                onSubmit={handleSendEmail}
                className="p-3 rounded-xl border border-border bg-secondary/40 space-y-2"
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
                    size="sm"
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
              <div className="p-3 rounded-xl border border-border bg-secondary/40 space-y-2">
                <p className="text-xs font-semibold text-foreground text-center">
                  Choose Bill Format
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => handlePrintReceipt("a4-gst")}
                    className="h-9 rounded-lg bg-foreground text-background hover:bg-foreground/90 text-xs font-semibold"
                  >
                    With GST Bill
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handlePrintReceipt("a4")}
                    className="h-9 rounded-lg border-border bg-card text-foreground hover:bg-secondary text-xs font-semibold"
                  >
                    Without GST Bill
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
