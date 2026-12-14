import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { BillingSettings, Invoice } from "@/models/types";
import { supabase } from "@/lib/supabase-browser";
import { amountInWords } from "@/lib/invoice-printer";

export interface CustomerContactLookup {
  email?: string;
  phone?: string;
}

export async function lookupCustomerContact(params: {
  customerName?: string;
  customerPhone?: string;
  businessRef?: number;
}): Promise<CustomerContactLookup> {
  const rawPhone = (params.customerPhone || "").trim();
  const phone = rawPhone && rawPhone !== "-" ? rawPhone : "";
  const rawName = (params.customerName || "").trim();
  const name =
    rawName && rawName !== "Guest Customer" && rawName !== "Customer"
      ? rawName
      : "";
  const bRef = params.businessRef;

  const result: CustomerContactLookup = {};

  try {
    // 1. Primary lookup in 'clients' table (latest intake record)
    if (phone) {
      let q = supabase
        .from("clients")
        .select("email, phone")
        .eq("phone", phone)
        .order("created_at", { ascending: false })
        .limit(1);
      if (bRef) q = q.eq("business_ref", bRef);
      const { data } = await q.maybeSingle();
      if (data) {
        if (data.email) result.email = String(data.email).trim();
        if (data.phone) result.phone = String(data.phone).trim();
      }
    }

    if ((!result.email || !result.phone) && name) {
      let q = supabase
        .from("clients")
        .select("email, phone")
        .ilike("name", name)
        .order("created_at", { ascending: false })
        .limit(1);
      if (bRef) q = q.eq("business_ref", bRef);
      const { data } = await q.maybeSingle();
      if (data) {
        if (!result.email && data.email) result.email = String(data.email).trim();
        if (!result.phone && data.phone) result.phone = String(data.phone).trim();
      }
    }

    // 2. Fallback to 'Customers' table if either field is still missing
    if ((!result.email || !result.phone) && phone) {
      let q = supabase
        .from("Customers")
        .select("customer_email, customer_phone")
        .eq("customer_phone", phone)
        .limit(1);
      if (bRef) q = q.eq("business_ref", bRef);
      const { data } = await q.maybeSingle();
      if (data) {
        if (!result.email && data.customer_email) {
          result.email = String(data.customer_email).trim();
        }
        if (!result.phone && data.customer_phone) {
          result.phone = String(data.customer_phone).trim();
        }
      }
    }

    if ((!result.email || !result.phone) && name) {
      let q = supabase
        .from("Customers")
        .select("customer_email, customer_phone")
        .ilike("customer_name", name)
        .limit(1);
      if (bRef) q = q.eq("business_ref", bRef);
      const { data } = await q.maybeSingle();
      if (data) {
        if (!result.email && data.customer_email) {
          result.email = String(data.customer_email).trim();
        }
        if (!result.phone && data.customer_phone) {
          result.phone = String(data.customer_phone).trim();
        }
      }
    }
  } catch {
    // Return whatever was found
  }

  return result;
}

function formatINRPlain(n: number): string {
  return Number(n || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

const IRA_LOGO_URL =
  "https://www.iraspa.in/_astro/logo.Dx6K46Uf_ZsIHmH.webp?dpl=dpl_Ejtpc48tcR5AYJYsEYRh21CA3uMr";

async function loadLogoPngDataUrl(url: string): Promise<string | null> {
  if (typeof window === "undefined") return null;
  try {
    return await new Promise((resolve) => {
      let settled = false;
      const done = (val: string | null) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(val);
      };
      const timer = setTimeout(() => done(null), 2000);

      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          if (!img.naturalWidth || !img.naturalHeight) {
            done(null);
            return;
          }
          const canvas = document.createElement("canvas");
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            done(null);
            return;
          }
          ctx.drawImage(img, 0, 0);
          const dataUrl = canvas.toDataURL("image/png");
          done(dataUrl.startsWith("data:image/png;base64,") ? dataUrl : null);
        } catch {
          done(null);
        }
      };
      img.onerror = () => done(null);
      img.src = url;
    });
  } catch {
    return null;
  }
}

export async function buildInvoicePdf(
  invoice: Invoice,
  settings?: BillingSettings
): Promise<{ doc: jsPDF; fileName: string }> {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const logoPng = await loadLogoPngDataUrl(IRA_LOGO_URL);
  const isGst = (invoice.gstRate || 0) > 0 || (invoice.cgst || 0) > 0 || (invoice.sgst || 0) > 0;
  const businessName =
    settings?.businessName && settings.businessName !== "Spa Management"
      ? settings.businessName.toUpperCase()
      : "IRA SPA PRIVATE LIMITED";
  const gstin = settings?.gstin || "29ACFFA5353F1ZF";
  const sacCode = settings?.sacCode || "999722";
  const address = settings?.address || "Mangalore, Dakshina Kannada, Karnataka";
  const phone = settings?.phone || "7022865999";
  const email = settings?.email || "customercare@iraspa.in";

  const dateStr = invoice.createdAt
    ? new Date(invoice.createdAt).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "2-digit",
      })
    : new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "2-digit",
      });

  // Page Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(isGst ? "TAX INVOICE" : "BILL", 105, 12, { align: "center" });

  // Top Header Box (Left: Company + Buyer, Right: 2x3 Meta Grid)
  const boxLeft = 12;
  const boxWidth = 186;
  const midX = 108;
  const topY = 15;
  const topHeight = 56;

  doc.setDrawColor(0);
  doc.setLineWidth(0.35);
  doc.rect(boxLeft, topY, boxWidth, topHeight);
  doc.line(midX, topY, midX, topY + topHeight);
  doc.line(boxLeft, topY + 31, midX, topY + 31);

  // Left: Company Details (with optional logo)
  let textStartX = boxLeft + 3;
  if (logoPng) {
    try {
      doc.setDrawColor(210);
      doc.roundedRect(boxLeft + 3, topY + 3, 14, 14, 1.5, 1.5, "S");
      doc.addImage(logoPng, "PNG", boxLeft + 3.6, topY + 3.6, 12.8, 12.8);
      doc.setDrawColor(0);
      textStartX = boxLeft + 20;
    } catch {
      doc.setDrawColor(0);
      textStartX = boxLeft + 3;
    }
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text(businessName, textStartX, topY + 6);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  let leftY = topY + 10.5;
  doc.text(address, textStartX, leftY, { maxWidth: midX - textStartX - 3 });
  leftY += 4.5;
  if (isGst) {
    doc.text(`GSTIN/UIN: ${gstin.toUpperCase()}`, textStartX, leftY);
    leftY += 4;
    doc.text("State Name : Karnataka, Code : 29", textStartX, leftY);
    leftY += 4;
  }
  doc.text(`Contact : ${phone}${email ? ` | E-Mail : ${email}` : ""}`, textStartX, leftY);

  // Left: Buyer (Bill to)
  doc.setFontSize(7.5);
  doc.text("Buyer (Bill to)", boxLeft + 3, topY + 35.5);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text(invoice.customerName || "Walk-in Customer", boxLeft + 3, topY + 40.5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  if (invoice.customerPhone && invoice.customerPhone !== "-") {
    doc.text(`Phone : ${invoice.customerPhone}`, boxLeft + 3, topY + 45.5);
  }
  if (isGst) {
    doc.text("State Name : Karnataka, Code : 29", boxLeft + 3, topY + 50);
  }

  // Right: 2x3 Meta Grid
  const rightMidX = midX + (boxLeft + boxWidth - midX) / 2;
  doc.line(rightMidX, topY, rightMidX, topY + 36);
  doc.line(midX, topY + 18, boxLeft + boxWidth, topY + 18);
  doc.line(midX, topY + 36, boxLeft + boxWidth, topY + 36);

  doc.setFontSize(7.5);
  doc.text("Invoice No.", midX + 2.5, topY + 4.5);
  doc.text("Dated", rightMidX + 2.5, topY + 4.5);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text(invoice.invoiceNumber, midX + 2.5, topY + 10);
  doc.text(dateStr, rightMidX + 2.5, topY + 10);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text("Mode/Terms of Payment", midX + 2.5, topY + 22.5);
  doc.text("Booking Ref.", rightMidX + 2.5, topY + 22.5);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text(
    `${invoice.paymentMethod || "UPI"} (${(invoice.paymentStatus || "unpaid").toUpperCase()})`,
    midX + 2.5,
    topY + 28
  );
  doc.text(
    invoice.bookingId ? `BK-${String(invoice.bookingId).padStart(4, "0")}` : "-",
    rightMidX + 2.5,
    topY + 28
  );

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text("Service Category", midX + 2.5, topY + 41);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text(
    isGst ? `Spa & Wellness Services (SAC ${sacCode})` : "Spa & Wellness Services",
    midX + 2.5,
    topY + 46.5
  );

  // Items Table
  const halfRate = ((invoice.gstRate || 0) / 2).toFixed(0);
  const bodyRows: any[] = invoice.items.map((item, idx) =>
    isGst
      ? [
          String(idx + 1),
          item.description || "Spa Treatment",
          item.sac || sacCode,
          String(item.qty || 1),
          formatINRPlain(item.rate),
          "",
          formatINRPlain(item.amount),
        ]
      : [
          String(idx + 1),
          item.description || "Spa Treatment",
          String(item.qty || 1),
          formatINRPlain(item.rate),
          "",
          formatINRPlain(item.amount),
        ]
  );

  if (invoice.discount > 0) {
    bodyRows.push(
      isGst
        ? ["", "Discount", "", "", "", "", `-${formatINRPlain(invoice.discount)}`]
        : ["", "Discount", "", "", "", `-${formatINRPlain(invoice.discount)}`]
    );
  }

  if (isGst) {
    bodyRows.push([
      "",
      `Output CGST @ ${halfRate}%`,
      "",
      "",
      halfRate,
      "%",
      formatINRPlain(invoice.cgst || 0),
    ]);
    bodyRows.push([
      "",
      `Output SGST @ ${halfRate}%`,
      "",
      "",
      halfRate,
      "%",
      formatINRPlain(invoice.sgst || 0),
    ]);
  }

  bodyRows.push(
    isGst
      ? ["", "Total", "", "", "", "", `Rs. ${formatINRPlain(invoice.total)}`]
      : ["", "Total", "", "", "", `Rs. ${formatINRPlain(invoice.total)}`]
  );

  autoTable(doc, {
    startY: topY + topHeight,
    margin: { left: boxLeft, right: 12 },
    theme: "grid",
    head: [
      isGst
        ? ["Sl No.", "Particulars", "HSN/SAC", "Qty", "Rate", "per", "Amount"]
        : ["Sl No.", "Particulars", "Qty", "Rate", "per", "Amount"],
    ],
    body: bodyRows,
    styles: {
      fontSize: 8.5,
      cellPadding: 2.5,
      lineColor: [0, 0, 0],
      lineWidth: 0.25,
      textColor: [0, 0, 0],
    },
    headStyles: {
      fillColor: [245, 245, 245],
      textColor: [0, 0, 0],
      fontStyle: "bold",
      halign: "center",
    },
    columnStyles: isGst
      ? {
          0: { cellWidth: 12, halign: "center" },
          1: { cellWidth: 82 },
          2: { cellWidth: 20, halign: "center" },
          3: { cellWidth: 14, halign: "center" },
          4: { cellWidth: 20, halign: "right" },
          5: { cellWidth: 10, halign: "center" },
          6: { cellWidth: 28, halign: "right", fontStyle: "bold" },
        }
      : {
          0: { cellWidth: 12, halign: "center" },
          1: { cellWidth: 102 },
          2: { cellWidth: 14, halign: "center" },
          3: { cellWidth: 20, halign: "right" },
          4: { cellWidth: 10, halign: "center" },
          5: { cellWidth: 28, halign: "right", fontStyle: "bold" },
        },
  });

  let curY =
    (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? topY + topHeight + 45;

  // Amount Chargeable (in words)
  const totalWords = amountInWords(invoice.total).replace(/^Rupees\s+/i, "INR ");
  doc.rect(boxLeft, curY, boxWidth, 12);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text("Amount Chargeable (in words)", boxLeft + 3, curY + 4);
  doc.text("E. & O.E", boxLeft + boxWidth - 3, curY + 4, { align: "right" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text(totalWords, boxLeft + 3, curY + 9.5);
  curY += 12;

  // GST Tax Summary Table
  if (isGst) {
    const taxable = invoice.taxableAmount || Math.max(0, invoice.subtotal - (invoice.discount || 0));
    const totalTax = (invoice.cgst || 0) + (invoice.sgst || 0);
    autoTable(doc, {
      startY: curY,
      margin: { left: boxLeft, right: 12 },
      theme: "grid",
      head: [
        [
          "SAC",
          "Taxable Value",
          "CGST Rate",
          "CGST Amt",
          "SGST Rate",
          "SGST Amt",
          "Total Tax",
        ],
      ],
      body: [
        [
          sacCode,
          formatINRPlain(taxable),
          `${halfRate}%`,
          formatINRPlain(invoice.cgst || 0),
          `${halfRate}%`,
          formatINRPlain(invoice.sgst || 0),
          formatINRPlain(totalTax),
        ],
      ],
      styles: {
        fontSize: 8,
        cellPadding: 2,
        lineColor: [0, 0, 0],
        lineWidth: 0.25,
        textColor: [0, 0, 0],
        halign: "right",
      },
      headStyles: {
        fillColor: [245, 245, 245],
        textColor: [0, 0, 0],
        fontStyle: "bold",
        halign: "center",
      },
      columnStyles: {
        0: { halign: "center" },
        2: { halign: "center" },
        4: { halign: "center" },
      },
    });
    curY =
      (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable
        ?.finalY ?? curY + 16;

    const taxWords = amountInWords(totalTax).replace(/^Rupees\s+/i, "INR ");
    doc.rect(boxLeft, curY, boxWidth, 8);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.text("Tax Amount (in words) :", boxLeft + 3, curY + 5);
    doc.setFont("helvetica", "bold");
    doc.text(taxWords, boxLeft + 38, curY + 5);
    curY += 8;
  }

  // Remarks, Bank Details & Authorised Signatory Footer Box
  const hasBank = Boolean(
    settings?.bankAccountHolder ||
      settings?.bankName ||
      settings?.bankAccountNo ||
      settings?.bankBranchIfsc
  );
  const footerHeight = hasBank ? 36 : 24;
  doc.rect(boxLeft, curY, boxWidth, footerHeight);
  doc.line(midX, curY, midX, curY + footerHeight);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("Remarks:", boxLeft + 3, curY + 5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text(
    settings?.footerNote || "Thank you for visiting Ira Spa!",
    boxLeft + 3,
    curY + 10,
    { maxWidth: midX - boxLeft - 6 }
  );

  let rightY = curY + 5;
  if (hasBank) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.text("Company's Bank Details", midX + 3, rightY);
    rightY += 4;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    if (settings?.bankAccountHolder) {
      doc.text(`A/c Holder's Name : ${settings.bankAccountHolder}`, midX + 3, rightY);
      rightY += 3.5;
    }
    if (settings?.bankName) {
      doc.text(`Bank Name : ${settings.bankName}`, midX + 3, rightY);
      rightY += 3.5;
    }
    if (settings?.bankAccountNo) {
      doc.text(`A/c No. : ${settings.bankAccountNo}`, midX + 3, rightY);
      rightY += 3.5;
    }
    if (settings?.bankBranchIfsc) {
      doc.text(`Branch & IFS Code : ${settings.bankBranchIfsc}`, midX + 3, rightY);
      rightY += 4;
    }
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text(`for ${businessName}`, boxLeft + boxWidth - 3, rightY + 1, {
    align: "right",
  });
  doc.setFont("helvetica", "normal");
  doc.text("Authorised Signatory", boxLeft + boxWidth - 3, curY + footerHeight - 3, {
    align: "right",
  });

  const safeNum = (invoice.invoiceNumber || "invoice").replace(
    /[^a-zA-Z0-9_-]/g,
    "-"
  );
  return { doc, fileName: `${safeNum}.pdf` };
}

export async function shareInvoicePdfOnWhatsApp(
  invoice: Invoice,
  settings?: BillingSettings
): Promise<void> {
  const { doc, fileName } = await buildInvoicePdf(invoice, settings);
  doc.save(fileName);

  const businessName = settings?.businessName || "Ira Luxury Spa";
  const upiId = settings?.upiId || "";
  const itemsList = invoice.items
    .map((it) => `• ${it.description} (₹${it.amount})`)
    .join("\n");

  const message = [
    `Hi ${invoice.customerName || "Guest"},`,
    `Thank you for visiting *${businessName}*`,
    "",
    `*Invoice:* ${invoice.invoiceNumber}`,
    invoice.createdAt
      ? `*Date:* ${new Date(invoice.createdAt).toLocaleDateString("en-IN")}`
      : "",
    itemsList,
    invoice.discount ? `Discount: -₹${invoice.discount}` : "",
    invoice.gstRate
      ? `GST (${invoice.gstRate}%): ₹${(invoice.cgst || 0) + (invoice.sgst || 0)}`
      : "",
    `*Total: ₹${invoice.total}*`,
    invoice.paymentStatus === "paid"
      ? `Paid via ${invoice.paymentMethod || "UPI"}`
      : upiId
      ? `Pay via UPI: ${upiId}`
      : "Payment Pending",
    "",
    "We look forward to welcoming you back soon!",
  ]
    .filter(Boolean)
    .join("\n");

  const rawPhone = (invoice.customerPhone || "").replace(/\D/g, "");
  const targetPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
  const url = targetPhone
    ? `https://wa.me/${targetPhone}?text=${encodeURIComponent(message)}`
    : `https://wa.me/?text=${encodeURIComponent(message)}`;

  window.open(url, "_blank");
}
