import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { BillingSettings, Invoice } from "@/models/types";
import { supabase } from "@/lib/supabase-browser";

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
  return `Rs. ${Number(n || 0).toLocaleString("en-IN")}`;
}

export function buildInvoicePdf(
  invoice: Invoice,
  settings?: BillingSettings
): { doc: jsPDF; fileName: string } {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const businessName = settings?.businessName || "IRA SPA PRIVATE LIMITED";
  const gstin = settings?.gstin || "";
  const address = settings?.address || "";
  const phone = settings?.phone || "";

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(businessName.toUpperCase(), 14, 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  let headerY = 24;
  if (address) {
    doc.text(address, 14, headerY);
    headerY += 4.5;
  }
  if (phone) {
    doc.text(`Phone: ${phone}`, 14, headerY);
    headerY += 4.5;
  }
  if (gstin && invoice.gstRate > 0) {
    doc.text(`GSTIN: ${gstin}`, 14, headerY);
    headerY += 4.5;
  }

  // Invoice Title & Meta
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(invoice.gstRate > 0 ? "TAX INVOICE" : "BILL / RECEIPT", 196, 18, {
    align: "right",
  });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const dateStr = invoice.createdAt
    ? new Date(invoice.createdAt).toLocaleDateString("en-IN")
    : new Date().toLocaleDateString("en-IN");
  doc.text(`Invoice No: ${invoice.invoiceNumber}`, 196, 24, { align: "right" });
  doc.text(`Date: ${dateStr}`, 196, 28.5, { align: "right" });
  doc.text(
    `Status: ${(invoice.paymentStatus || "unpaid").toUpperCase()}${
      invoice.paymentMethod ? ` (${invoice.paymentMethod})` : ""
    }`,
    196,
    33,
    { align: "right" }
  );

  // Customer Details
  const metaTop = Math.max(headerY + 4, 40);
  doc.setDrawColor(210);
  doc.line(14, metaTop, 196, metaTop);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("Billed To:", 14, metaTop + 7);
  doc.setFont("helvetica", "normal");
  doc.text(invoice.customerName || "Guest Customer", 14, metaTop + 12);
  if (invoice.customerPhone && invoice.customerPhone !== "-") {
    doc.text(`Phone: ${invoice.customerPhone}`, 14, metaTop + 16.5);
  }

  // Items Table
  const rows = invoice.items.map((item, idx) => [
    String(idx + 1),
    item.description,
    String(item.qty || 1),
    formatINRPlain(item.rate),
    formatINRPlain(item.amount),
  ]);

  autoTable(doc, {
    startY: metaTop + 23,
    head: [["#", "Service / Treatment", "Qty", "Rate", "Amount"]],
    body: rows,
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: [40, 40, 40], textColor: 255 },
    columnStyles: {
      0: { cellWidth: 12, halign: "center" },
      2: { cellWidth: 16, halign: "center" },
      3: { cellWidth: 32, halign: "right" },
      4: { cellWidth: 34, halign: "right" },
    },
  });

  const finalY =
    (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? metaTop + 50;

  // Totals
  let totalY = finalY + 8;
  doc.setFontSize(9.5);
  doc.setFont("helvetica", "normal");
  doc.text("Subtotal:", 150, totalY, { align: "right" });
  doc.text(formatINRPlain(invoice.subtotal), 196, totalY, { align: "right" });

  if (invoice.discount > 0) {
    totalY += 5.5;
    doc.text("Discount:", 150, totalY, { align: "right" });
    doc.text(`-${formatINRPlain(invoice.discount)}`, 196, totalY, {
      align: "right",
    });
  }

  if (invoice.gstRate > 0) {
    totalY += 5.5;
    doc.text(`CGST (${invoice.gstRate / 2}%):`, 150, totalY, {
      align: "right",
    });
    doc.text(formatINRPlain(invoice.cgst || 0), 196, totalY, {
      align: "right",
    });

    totalY += 5.5;
    doc.text(`SGST (${invoice.gstRate / 2}%):`, 150, totalY, {
      align: "right",
    });
    doc.text(formatINRPlain(invoice.sgst || 0), 196, totalY, {
      align: "right",
    });
  }

  totalY += 7;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Total:", 150, totalY, { align: "right" });
  doc.text(formatINRPlain(invoice.total), 196, totalY, { align: "right" });

  // Footer
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(110);
  doc.text(
    settings?.footerNote || "Thank you for visiting Ira Spa!",
    105,
    totalY + 14,
    { align: "center" }
  );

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
  const { doc, fileName } = buildInvoicePdf(invoice, settings);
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
