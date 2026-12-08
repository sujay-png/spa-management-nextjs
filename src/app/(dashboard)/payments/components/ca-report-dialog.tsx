"use client";

import { useState, useMemo, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Calendar,
  Check,
  Download,
  ShieldCheck,
  Loader2,
  Info,
  FileText,
  Send,
  Mail,
} from "lucide-react";
import { Invoice, BillingSettings } from "@/models/types";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface CaReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoices: Invoice[];
  settings?: BillingSettings;
}

type CaPeriod =
  | "today"
  | "thisMonth"
  | "lastMonth"
  | "currentQuarter"
  | "financialYear"
  | "allTime"
  | "custom";

type CaTaxFilter = "all" | "gstOnly" | "nonGstOnly";

const IRA_LOGO_URL =
  "https://www.iraspa.in/_astro/logo.Dx6K46Uf_ZsIHmH.webp?dpl=dpl_Ejtpc48tcR5AYJYsEYRh21CA3uMr";

async function loadLogoPngDataUrl(url: string): Promise<string | null> {
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Logo load failed"));
      img.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || 200;
    canvas.height = img.naturalHeight || 200;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);
    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}

export function CaReportDialog({
  open,
  onOpenChange,
  invoices,
  settings,
}: CaReportDialogProps) {
  const [period, setPeriod] = useState<CaPeriod>("today");
  const [taxFilter, setTaxFilter] = useState<CaTaxFilter>("all");
  const [includeVoid, setIncludeVoid] = useState(false);
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [showWhatsappForm, setShowWhatsappForm] = useState(false);
  const [whatsappPhone, setWhatsappPhone] = useState("");
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [emailTo, setEmailTo] = useState("");
  const [emailSending, setEmailSending] = useState(false);
  const [emailFeedback, setEmailFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const businessName =
    settings?.businessName && settings.businessName !== "Spa Management"
      ? settings.businessName.toUpperCase()
      : "IRA SPA PRIVATE LIMITED";
  const gstin = settings?.gstin || "29ACFFA5353F1ZF";

  // Calculate Date Range according to period
  const dateRange = useMemo(() => {
    if (!mounted) {
      return {
        start: new Date(0),
        end: new Date(0),
        label: "Loading...",
      };
    }
    const now = new Date();
    switch (period) {
      case "today": {
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
        const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
        return {
          start,
          end,
          label: `Daily (${now.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })})`,
        };
      }
      case "thisMonth":
        return {
          start: new Date(now.getFullYear(), now.getMonth(), 1),
          end: new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59),
          label: `This Month (${now.toLocaleString("en-IN", { month: "long", year: "numeric" })})`,
        };
      case "lastMonth": {
        const lastMonth = now.getMonth() === 0 ? 11 : now.getMonth() - 1;
        const lastYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
        const start = new Date(lastYear, lastMonth, 1);
        const end = new Date(lastYear, lastMonth + 1, 0, 23, 59, 59);
        return {
          start,
          end,
          label: `Last Month (${start.toLocaleString("en-IN", { month: "long", year: "numeric" })})`,
        };
      }
      case "currentQuarter": {
        const qStartMonth = Math.floor(now.getMonth() / 3) * 3;
        const start = new Date(now.getFullYear(), qStartMonth, 1);
        const end = new Date(now.getFullYear(), qStartMonth + 3, 0, 23, 59, 59);
        return {
          start,
          end,
          label: `Current Quarter (${start.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} - ${end.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })})`,
        };
      }
      case "financialYear": {
        const fyStartYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
        const start = new Date(fyStartYear, 3, 1);
        const end = new Date(fyStartYear + 1, 2, 31, 23, 59, 59);
        return {
          start,
          end,
          label: `Financial Year FY ${fyStartYear}-${fyStartYear + 1}`,
        };
      }
      case "allTime":
        return {
          start: new Date(2020, 0, 1),
          end: new Date(now.getFullYear() + 1, 11, 31),
          label: "All Time (Cumulative)",
        };
      case "custom": {
        const start = customStart ? new Date(customStart) : new Date(now.getFullYear(), now.getMonth(), 1);
        const end = customEnd ? new Date(customEnd + "T23:59:59") : now;
        return {
          start,
          end,
          label: `Custom (${start.toLocaleDateString("en-IN")} to ${end.toLocaleDateString("en-IN")})`,
        };
      }
    }
  }, [period, customStart, customEnd, mounted]);

  // Filter invoices for active date range and void option
  const periodInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      if (!includeVoid && inv.paymentStatus === "void") return false;
      if (!inv.createdAt) return false;
      const invDate = new Date(inv.createdAt);
      return invDate >= dateRange.start && invDate <= dateRange.end;
    });
  }, [invoices, dateRange, includeVoid]);

  // Dual metrics matching screenshot
  const metrics = useMemo(() => {
    let totalRevenue = 0;
    let gstTaxable = 0;
    let gstCgst = 0;
    let gstSgst = 0;
    let gstGrossRevenue = 0;
    let nonGstRevenue = 0;
    let gstCount = 0;
    let nonGstCount = 0;

    let upiTotal = 0;
    let upiCount = 0;
    let cashTotal = 0;
    let cashCount = 0;
    let cardTotal = 0;
    let cardCount = 0;
    let unpaidTotal = 0;
    let unpaidCount = 0;

    for (const inv of periodInvoices) {
      const isGst = (inv.gstRate || 0) > 0 || (inv.cgst || 0) > 0;
      totalRevenue += inv.total || 0;

      if (isGst) {
        gstCount++;
        gstTaxable += inv.taxableAmount || 0;
        gstCgst += inv.cgst || 0;
        gstSgst += inv.sgst || 0;
        gstGrossRevenue += inv.total || 0;
      } else {
        nonGstCount++;
        nonGstRevenue += inv.total || 0;
      }

      if (inv.paymentStatus === "paid") {
        const m = (inv.paymentMethod || "UPI").toUpperCase();
        if (m.includes("UPI") || m.includes("QR")) {
          upiTotal += inv.total || 0;
          upiCount++;
        } else if (m.includes("CASH")) {
          cashTotal += inv.total || 0;
          cashCount++;
        } else if (m.includes("CARD") || m.includes("POS")) {
          cardTotal += inv.total || 0;
          cardCount++;
        } else {
          upiTotal += inv.total || 0;
          upiCount++;
        }
      } else if (inv.paymentStatus === "unpaid") {
        unpaidTotal += inv.total || 0;
        unpaidCount++;
      }
    }

    return {
      totalInvoices: periodInvoices.length,
      totalRevenue,
      gstTaxable,
      gstCgst,
      gstSgst,
      gstTotalTax: gstCgst + gstSgst,
      gstGrossRevenue,
      nonGstRevenue,
      gstCount,
      nonGstCount,
      upiTotal,
      upiCount,
      cashTotal,
      cashCount,
      cardTotal,
      cardCount,
      unpaidTotal,
      unpaidCount,
    };
  }, [periodInvoices]);

  // Filtered list matching the current tax filter
  const displayInvoices = useMemo(() => {
    return periodInvoices.filter((inv) => {
      const isGst = (inv.gstRate || 0) > 0 || (inv.cgst || 0) > 0;
      if (taxFilter === "gstOnly" && !isGst) return false;
      if (taxFilter === "nonGstOnly" && isGst) return false;
      return true;
    });
  }, [periodInvoices, taxFilter]);

  // Build CA Audit Summary Report PDF (reused by Download, WhatsApp, and Email)
  const buildCaReportPdf = async () => {
    const logoPng = await loadLogoPngDataUrl(IRA_LOGO_URL);
    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

      const generatedAt = new Date().toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
      const sacCode = settings?.sacCode || "999722";

      // Brand Logo Box (top-left)
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.35);
      if (logoPng) {
        doc.roundedRect(14, 10, 14, 14, 2, 2, "S");
        doc.addImage(logoPng, "PNG", 14.7, 10.7, 12.6, 12.6);
      } else {
        doc.setDrawColor(20, 20, 20);
        doc.roundedRect(14, 10, 14, 14, 2, 2, "S");
        doc.ellipse(21, 15.5, 1.3, 3.2, "S");
        doc.ellipse(18.5, 17.2, 1.1, 2.5, "S");
        doc.ellipse(23.5, 17.2, 1.1, 2.5, "S");
        doc.line(17.5, 20.8, 24.5, 20.8);
      }

      // Header title & CA metadata
      doc.setTextColor(0);
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text(businessName.toUpperCase(), 32, 15.5);

      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(90);
      doc.text(
        `Chartered Accountant (CA) Tax & Billing Report  |  Period: ${dateRange.label}  |  GSTIN: ${gstin}`,
        32,
        20.5
      );
      doc.text(`Generated: ${generatedAt}  |  SAC: ${sacCode} (Spa & Wellness Services)`, 32, 25);

      // CA Financial Summary Strip
      doc.setDrawColor(215, 215, 215);
      doc.setFillColor(247, 247, 247);
      doc.roundedRect(14, 29, 269, 17, 2, 2, "FD");

      doc.setTextColor(60);
      doc.setFontSize(7.5);
      doc.setFont("helvetica", "bold");
      doc.text("TOTAL TURNOVER", 18, 35);
      doc.text("TAXABLE VALUE", 68, 35);
      doc.text("CGST (9%)", 116, 35);
      doc.text("SGST (9%)", 152, 35);
      doc.text("TOTAL OUTPUT GST", 188, 35);
      doc.text("COLLECTION TRAIL", 232, 35);

      doc.setFontSize(9.5);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(0);
      doc.text(`Rs. ${metrics.totalRevenue.toLocaleString("en-IN")}`, 18, 41.5);
      doc.text(`Rs. ${metrics.gstTaxable.toLocaleString("en-IN")}`, 68, 41.5);
      doc.text(`Rs. ${metrics.gstCgst.toLocaleString("en-IN")}`, 116, 41.5);
      doc.text(`Rs. ${metrics.gstSgst.toLocaleString("en-IN")}`, 152, 41.5);
      doc.text(`Rs. ${metrics.gstTotalTax.toLocaleString("en-IN")}`, 188, 41.5);

      doc.setFontSize(7.5);
      doc.setFont("helvetica", "normal");
      doc.text(
        `UPI: Rs. ${metrics.upiTotal} | Cash: Rs. ${metrics.cashTotal} | Card: Rs. ${metrics.cardTotal}`,
        232,
        41.5
      );

      // Itemized CA Audit Table
      const tableRows = displayInvoices.map((inv, idx) => {
        const dateStr = inv.createdAt
          ? new Date(inv.createdAt).toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })
          : "—";
        const itemsStr = inv.items
          ? inv.items.map((it) => it.description).join(", ")
          : "Spa Treatment";
        const cgst = inv.cgst || 0;
        const sgst = inv.sgst || 0;

        return [
          String(idx + 1),
          inv.invoiceNumber,
          dateStr,
          inv.customerName + (inv.customerPhone ? `\n${inv.customerPhone}` : ""),
          itemsStr,
          sacCode,
          `Rs. ${(inv.taxableAmount || inv.total).toLocaleString("en-IN")}`,
          `Rs. ${cgst.toLocaleString("en-IN")}`,
          `Rs. ${sgst.toLocaleString("en-IN")}`,
          `Rs. ${(cgst + sgst).toLocaleString("en-IN")}`,
          inv.paymentMethod || "UPI",
          `Rs. ${inv.total.toLocaleString("en-IN")}`,
        ];
      });

      autoTable(doc, {
        startY: 50,
        head: [
          [
            "Sl No.",
            "Invoice No.",
            "Date",
            "Client",
            "Service / Treatment",
            "SAC",
            "Taxable",
            "CGST",
            "SGST",
            "Total GST",
            "Mode",
            "Total",
          ],
        ],
        body: tableRows,
        theme: "grid",
        headStyles: {
          fillColor: [30, 30, 30],
          textColor: [255, 255, 255],
          fontStyle: "bold",
          fontSize: 7.5,
          halign: "left",
        },
        bodyStyles: {
          fontSize: 7.5,
          textColor: [25, 25, 25],
          lineColor: [220, 220, 220],
        },
        columnStyles: {
          0: { cellWidth: 11, halign: "center" },
          1: { cellWidth: 28, fontStyle: "bold" },
          2: { cellWidth: 21 },
          3: { cellWidth: 34 },
          4: { cellWidth: 50 },
          5: { cellWidth: 16, halign: "center" },
          6: { cellWidth: 22, halign: "right" },
          7: { cellWidth: 18, halign: "right" },
          8: { cellWidth: 18, halign: "right" },
          9: { cellWidth: 20, halign: "right" },
          10: { cellWidth: 14, halign: "center" },
          11: { cellWidth: 22, halign: "right", fontStyle: "bold" },
        },
        margin: { left: 14, right: 14 },
      });

      const fileName = `ira_spa_ca_report_${period}_${new Date().toISOString().slice(0, 10)}.pdf`;
      return { doc, fileName };
  };

  const handleDownloadPdf = async () => {
    setIsExportingPdf(true);
    try {
      const { doc, fileName } = await buildCaReportPdf();
      doc.save(fileName);
      onOpenChange(false);
    } catch (err) {
      console.error("PDF generation error:", err);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleWhatsAppShare = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsExportingPdf(true);
    try {
      const { doc, fileName } = await buildCaReportPdf();
      doc.save(fileName);

      const message = [
        `*${businessName} - Billing & Tax Report*`,
        `Period: ${dateRange.label}`,
        `Total Bills: ${metrics.totalInvoices}`,
        `GST Turnover: ₹${metrics.gstGrossRevenue.toLocaleString("en-IN")} (CGST ₹${metrics.gstCgst.toLocaleString("en-IN")} + SGST ₹${metrics.gstSgst.toLocaleString("en-IN")})`,
        `Non-GST Turnover: ₹${metrics.nonGstRevenue.toLocaleString("en-IN")}`,
        `*Gross Turnover: ₹${metrics.totalRevenue.toLocaleString("en-IN")}*`,
        "",
        "Please find the downloaded PDF report attached.",
      ].join("\n");

      const rawPhone = whatsappPhone.replace(/\D/g, "");
      const targetPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
      const url = targetPhone
        ? `https://wa.me/${targetPhone}?text=${encodeURIComponent(message)}`
        : `https://wa.me/?text=${encodeURIComponent(message)}`;

      window.open(url, "_blank");
    } catch (err) {
      console.error("WhatsApp report share error:", err);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleSendReportEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const recipient = emailTo.trim();
    if (!recipient) {
      setEmailFeedback({
        type: "error",
        message: "Please enter a recipient email address.",
      });
      return;
    }

    setEmailSending(true);
    setEmailFeedback(null);
    try {
      const { doc, fileName } = await buildCaReportPdf();
      const dataUri = doc.output("datauristring");
      const pdfBase64 = dataUri.split(",")[1] || "";

      const res = await fetch("/api/invoices/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: recipient,
          subject: `${businessName} Billing & Tax Report (${dateRange.label})`,
          text: `Please find attached the Billing & Tax Report for ${dateRange.label}. Gross Turnover: Rs. ${metrics.totalRevenue.toLocaleString("en-IN")} (${metrics.totalInvoices} bills).`,
          fileName,
          pdfBase64,
          businessName,
          customerName: "Team",
          invoiceNumber: dateRange.label,
          summaryLabel: "Report Period",
          introText: `Please find your ${businessName} Billing & Tax Report attached as a PDF for your records.`,
          dateStr: new Date().toLocaleDateString("en-IN"),
          totalFormatted: `₹${metrics.totalRevenue.toLocaleString("en-IN")}`,
          paymentStatus: "paid",
          paymentMethod: `${metrics.totalInvoices} Bills`,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Failed to send report email.");
      }

      setEmailFeedback({
        type: "success",
        message: `Report PDF sent to ${recipient}.`,
      });
    } catch (err) {
      setEmailFeedback({
        type: "error",
        message:
          err instanceof Error ? err.message : "Failed to send report email.",
      });
    } finally {
      setEmailSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="!max-w-[1100px] !w-[96vw] sm:!max-w-[1100px] p-0 overflow-hidden bg-card border-border text-foreground shadow-2xl rounded-2xl">
        {/* Header */}
        <DialogHeader className="p-6 pb-4 border-b border-border bg-card">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3.5">
              <div className="p-2.5 rounded-xl border border-border bg-secondary/50 text-foreground">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-xl font-heading font-semibold text-foreground">
                  Export Billing & Tax Report (GST & Non-GST)
                </DialogTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Separate reports for GST tax invoices and Non-GST bills with SAC codes, tax liabilities & payment trails
                </p>
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="p-6 space-y-6 text-sm max-h-[75vh] overflow-y-auto">
          {/* Row 1: Bill Classification */}
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Bill Classification:
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setTaxFilter("all")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                  taxFilter === "all"
                    ? "bg-foreground text-background border-foreground shadow-2xs"
                    : "bg-card text-foreground border-border hover:bg-secondary/60"
                }`}
              >
                {taxFilter === "all" && <Check className="w-3.5 h-3.5" />}
                All Bills ({metrics.totalInvoices})
              </button>
              <button
                type="button"
                onClick={() => setTaxFilter("gstOnly")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                  taxFilter === "gstOnly"
                    ? "bg-foreground text-background border-foreground shadow-2xs"
                    : "bg-card text-foreground border-border hover:bg-secondary/60"
                }`}
              >
                {taxFilter === "gstOnly" && <Check className="w-3.5 h-3.5" />}
                GST Bills ({metrics.gstCount})
              </button>
              <button
                type="button"
                onClick={() => setTaxFilter("nonGstOnly")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                  taxFilter === "nonGstOnly"
                    ? "bg-foreground text-background border-foreground shadow-2xs"
                    : "bg-card text-foreground border-border hover:bg-secondary/60"
                }`}
              >
                {taxFilter === "nonGstOnly" && <Check className="w-3.5 h-3.5" />}
                Non-GST Bills ({metrics.nonGstCount})
              </button>
            </div>
          </div>

          {/* Row 2: Select Reporting Period */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
              Select Reporting Period
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "today", label: "Daily (Today)" },
                { id: "thisMonth", label: "This Month" },
                { id: "lastMonth", label: "Last Month" },
                { id: "currentQuarter", label: "Current Quarter" },
                { id: "financialYear", label: "Financial Year (FY)" },
                { id: "allTime", label: "All Time" },
                { id: "custom", label: "Custom Date Range", isCustom: true },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPeriod(item.id as CaPeriod)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    period === item.id
                      ? "bg-foreground text-background border-foreground shadow-2xs"
                      : "bg-card text-foreground border-border hover:bg-secondary/60"
                  }`}
                >
                  {period === item.id && !item.isCustom && <Check className="w-3.5 h-3.5" />}
                  {item.isCustom && <Calendar className="w-3.5 h-3.5" />}
                  {item.label}
                </button>
              ))}
            </div>

            {/* Custom Date Pickers */}
            {period === "custom" && (
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="text-[11px] text-muted-foreground">From Date</label>
                  <input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-border bg-background text-xs text-foreground mt-1"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-muted-foreground">To Date</label>
                  <input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-border bg-background text-xs text-foreground mt-1"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Row 3: Info Strip */}
          <div className="flex items-center justify-between text-xs pt-1 text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5" />
              <span>Active Range: <strong className="text-foreground font-semibold">{dateRange.label}</strong></span>
            </div>
            <label className="flex items-center gap-2 cursor-pointer text-foreground">
              <input
                type="checkbox"
                checked={includeVoid}
                onChange={(e) => setIncludeVoid(e.target.checked)}
                className="w-4 h-4 rounded border-border text-foreground focus:ring-0"
              />
              <span>Include Voided Bills</span>
            </label>
          </div>

          {/* Row 4: Dual Breakdown Cards (GST vs Non-GST) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Left: GST Bills Card */}
            <div className="p-4 rounded-xl border border-border bg-card space-y-3.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-foreground text-background">
                  GST Bills (Tax Invoices)
                </span>
                <span className="text-xs font-bold text-foreground">
                  {metrics.gstCount} Invoices
                </span>
              </div>
              <div className="border-t border-border pt-3 grid grid-cols-3 gap-2">
                <div>
                  <span className="text-[11px] text-muted-foreground">Taxable Turnover</span>
                  <p className="text-sm font-bold text-foreground mt-0.5">₹{metrics.gstTaxable.toLocaleString("en-IN")}</p>
                  <span className="text-[10px] text-muted-foreground">Base Sales</span>
                </div>
                <div>
                  <span className="text-[11px] text-muted-foreground">CGST (9%)</span>
                  <p className="text-sm font-bold text-foreground mt-0.5">₹{metrics.gstCgst.toLocaleString("en-IN")}</p>
                  <span className="text-[10px] text-muted-foreground">Central Tax</span>
                </div>
                <div>
                  <span className="text-[11px] text-muted-foreground">SGST (9%)</span>
                  <p className="text-sm font-bold text-foreground mt-0.5">₹{metrics.gstSgst.toLocaleString("en-IN")}</p>
                  <span className="text-[10px] text-muted-foreground">State Tax</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border">
                <div>
                  <span className="text-[11px] text-muted-foreground">Output GST Liability</span>
                  <p className="text-base font-extrabold text-foreground mt-0.5">₹{metrics.gstTotalTax.toLocaleString("en-IN")}</p>
                  <span className="text-[10px] text-muted-foreground">Payable to Govt</span>
                </div>
                <div>
                  <span className="text-[11px] text-muted-foreground">GST Gross Billing</span>
                  <p className="text-base font-bold text-foreground mt-0.5">₹{metrics.gstGrossRevenue.toLocaleString("en-IN")}</p>
                  <span className="text-[10px] text-muted-foreground">Taxable + GST</span>
                </div>
              </div>
            </div>

            {/* Right: Non-GST Bills Card */}
            <div className="p-4 rounded-xl border border-border bg-card space-y-3.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-secondary text-foreground border border-border">
                  Non-GST Bills
                </span>
                <span className="text-xs font-bold text-foreground">
                  {metrics.nonGstCount} Bills
                </span>
              </div>
              <div className="border-t border-border pt-3 space-y-3">
                <div className="flex justify-between items-baseline">
                  <div>
                    <span className="text-[11px] text-muted-foreground">Non-GST Turnover</span>
                    <span className="text-[10px] text-muted-foreground block">Exempt / Bill of Supply</span>
                  </div>
                  <p className="text-sm font-bold text-foreground">₹{metrics.nonGstRevenue.toLocaleString("en-IN")}</p>
                </div>
                <div className="flex justify-between items-baseline pt-2 border-t border-border">
                  <div>
                    <span className="text-[11px] text-muted-foreground">Combined Gross Turnover</span>
                    <span className="text-[10px] text-muted-foreground block">{metrics.totalInvoices} Total Bills</span>
                  </div>
                  <p className="text-base font-extrabold text-foreground">₹{metrics.totalRevenue.toLocaleString("en-IN")}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Row 5: Collections Trail Bar */}
          <div className="p-3.5 rounded-xl border border-border bg-card flex flex-wrap items-center gap-4 text-xs shadow-2xs">
            <span className="font-bold text-foreground">Collections Trail:</span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="w-2 h-2 rounded-full bg-foreground" />
              UPI / QR: <strong>₹{metrics.upiTotal.toLocaleString("en-IN")}</strong> ({metrics.upiCount})
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="w-2 h-2 rounded-full bg-foreground/60" />
              Cash: <strong>₹{metrics.cashTotal.toLocaleString("en-IN")}</strong> ({metrics.cashCount})
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="w-2 h-2 rounded-full bg-foreground/40" />
              Card: <strong>₹{metrics.cardTotal.toLocaleString("en-IN")}</strong> ({metrics.cardCount})
            </span>
            {metrics.unpaidCount > 0 && (
              <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
                <span className="w-2 h-2 rounded-full bg-muted-foreground" />
                Unpaid: <strong>₹{metrics.unpaidTotal.toLocaleString("en-IN")}</strong> ({metrics.unpaidCount})
              </span>
            )}
          </div>

          {/* Row 6: CA Ready Notice */}
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl border border-border bg-secondary/40 text-xs text-foreground">
            <ShieldCheck className="h-4 w-4 shrink-0 text-foreground mt-0.5" />
            <span>
              <strong>CA Ready:</strong> GST bills and Non-GST bills are exported in separate sections with SAC code, 9% CGST / 9% SGST output liabilities, and audit trails for direct filing in GSTR-1 & Income Tax.
            </span>
          </div>
        </div>

        {/* Inline WhatsApp Form when WhatsApp is toggled */}
        {showWhatsappForm && (
          <form
            onSubmit={handleWhatsAppShare}
            className="px-6 py-3 border-t border-border bg-secondary/40 space-y-2"
          >
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="tel"
                required
                value={whatsappPhone}
                onChange={(e) => setWhatsappPhone(e.target.value)}
                placeholder="Enter WhatsApp number (e.g. 9876543210)"
                className="flex-1 h-9 rounded-lg border border-border bg-card px-3 text-xs text-foreground outline-none focus:border-foreground/40"
              />
              <Button
                type="submit"
                disabled={isExportingPdf || displayInvoices.length === 0}
                className="h-9 px-4 rounded-lg bg-foreground text-background hover:bg-foreground/90 text-xs font-semibold"
              >
                {isExportingPdf ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    Preparing...
                  </>
                ) : (
                  "Send via WhatsApp"
                )}
              </Button>
            </div>
          </form>
        )}

        {/* Inline Email Form when Email is toggled */}
        {showEmailForm && (
          <form
            onSubmit={handleSendReportEmail}
            className="px-6 py-3 border-t border-border bg-secondary/40 space-y-2"
          >
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="email"
                required
                value={emailTo}
                onChange={(e) => setEmailTo(e.target.value)}
                placeholder="ca@example.com"
                className="flex-1 h-9 rounded-lg border border-border bg-card px-3 text-xs text-foreground outline-none focus:border-foreground/40"
              />
              <Button
                type="submit"
                disabled={emailSending || displayInvoices.length === 0}
                className="h-9 px-4 rounded-lg bg-foreground text-background hover:bg-foreground/90 text-xs font-semibold"
              >
                {emailSending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    Sending...
                  </>
                ) : (
                  "Send Report PDF"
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

        {/* Footer Actions: Download, WhatsApp & Email */}
        <div className="p-4 px-6 border-t border-border bg-card flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="text-xs h-10 px-5 rounded-xl border-border bg-card text-foreground hover:bg-secondary font-medium"
          >
            Close
          </Button>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowWhatsappForm((prev) => !prev);
                setShowEmailForm(false);
              }}
              disabled={isExportingPdf || displayInvoices.length === 0}
              className="text-xs h-10 px-4 rounded-xl border-border bg-card text-foreground hover:bg-secondary font-semibold"
            >
              <Send className="w-4 h-4 mr-1.5 text-emerald-600" />
              WhatsApp
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowEmailForm((prev) => !prev);
                setShowWhatsappForm(false);
                setEmailFeedback(null);
              }}
              disabled={displayInvoices.length === 0}
              className="text-xs h-10 px-4 rounded-xl border-border bg-card text-foreground hover:bg-secondary font-semibold"
            >
              <Mail className="w-4 h-4 mr-1.5" />
              Email
            </Button>

            <Button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isExportingPdf || displayInvoices.length === 0}
              className="text-xs h-10 px-6 rounded-xl bg-foreground text-background hover:bg-foreground/90 font-semibold shadow-2xs"
            >
              {isExportingPdf ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Download className="w-4 h-4 mr-2" />
              )}
              {isExportingPdf ? "Generating PDF..." : "Download PDF Report"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
