import { Invoice, BillingSettings } from "@/models/types";

// Indian Numbering System: Convert number to words (Rupees and Paise)
const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function twoDigits(n: number): string {
  if (n < 20) return ONES[n];
  const t = TENS[Math.floor(n / 10)];
  const o = ONES[n % 10];
  return o ? `${t} ${o}` : t;
}

function threeDigits(n: number): string {
  const h = Math.floor(n / 100);
  const rest = n % 100;
  const parts: string[] = [];
  if (h > 0) parts.push(`${ONES[h]} Hundred`);
  if (rest > 0) parts.push(twoDigits(rest));
  return parts.join(" ");
}

function intToWords(n: number): string {
  if (n === 0) return "Zero";
  const parts: string[] = [];

  const crore = Math.floor(n / 10000000);
  n %= 10000000;

  const lakh = Math.floor(n / 100000);
  n %= 100000;

  const thousand = Math.floor(n / 1000);
  n %= 1000;

  if (crore > 0) parts.push(`${intToWords(crore)} Crore`);
  if (lakh > 0) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${twoDigits(thousand)} Thousand`);
  if (n > 0) parts.push(threeDigits(n));

  return parts.join(" ");
}

export function amountInWords(amount: number): string {
  const rupees = Math.floor(amount);
  const paise = Math.round((amount - rupees) * 100);

  let result = `Rupees ${intToWords(rupees)}`;
  if (paise > 0) {
    result += ` and ${twoDigits(paise)} Paise`;
  }
  result += " Only";
  return result;
}

function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(dateStr?: string): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

/**
 * Generates and triggers print for the A4 Tax Invoice matching Flutter 1:1 in black & white.
 */
export function printA4Invoice(invoice: Invoice, settings?: BillingSettings): void {
  const businessName = settings?.businessName || "Ira Luxury Spa";
  const address = settings?.address || "";
  const phone = settings?.phone || "";
  const email = settings?.email || "";
  const gstin = settings?.gstin || "";
  const sacCode = settings?.sacCode || "999722";
  const footerNote =
    settings?.footerNote ||
    "Thank you for visiting. We look forward to seeing you again!";

  const isPaid = invoice.paymentStatus === "paid";
  const invoiceDate = formatDate(invoice.createdAt || invoice.serviceDate);
  const paidDateTime = formatDateTime(invoice.paidAt || invoice.createdAt);

  const gstRate = invoice.gstRate || 0;
  const halfGstRate = gstRate > 0 ? (gstRate / 2).toFixed(0) : "9";

  const rowsHtml = invoice.items
    .map((item, idx) => {
      const itemSac = item.sac || sacCode;
      return `
        <tr>
          <td style="padding: 10px 8px; border-bottom: 1px solid #e5e5e5; text-align: center; font-size: 13px;">${idx + 1}</td>
          <td style="padding: 10px 8px; border-bottom: 1px solid #e5e5e5; font-size: 13px; font-weight: 500;">${item.description || "-"}</td>
          <td style="padding: 10px 8px; border-bottom: 1px solid #e5e5e5; text-align: center; font-size: 13px; font-family: monospace;">${itemSac}</td>
          <td style="padding: 10px 8px; border-bottom: 1px solid #e5e5e5; text-align: center; font-size: 13px;">${item.qty}</td>
          <td style="padding: 10px 8px; border-bottom: 1px solid #e5e5e5; text-align: right; font-size: 13px;">${formatINR(item.rate)}</td>
          <td style="padding: 10px 8px; border-bottom: 1px solid #e5e5e5; text-align: right; font-size: 13px; font-weight: 600;">${formatINR(item.amount)}</td>
        </tr>
      `;
    })
    .join("");

  const words = amountInWords(invoice.total);

  const printHtml = `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <title>Tax Invoice - ${invoice.invoiceNumber}</title>
        <style>
          @page {
            size: A4 portrait;
            margin: 16mm 18mm 16mm 18mm;
          }
          * {
            box-sizing: border-box;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            color: #000;
            background: #fff;
            margin: 0;
            padding: 0;
            line-height: 1.4;
          }
          .invoice-container {
            max-width: 100%;
            margin: 0 auto;
          }
          .header-row {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 24px;
          }
          .biz-brand {
            font-size: 28px;
            font-weight: 800;
            color: #000;
            letter-spacing: -0.5px;
            margin: 0 0 4px 0;
          }
          .biz-info {
            font-size: 12px;
            color: #444;
            line-height: 1.5;
          }
          .biz-gstin {
            font-size: 12px;
            font-weight: 700;
            color: #000;
            margin-top: 4px;
          }
          .invoice-title-block {
            text-align: right;
          }
          .invoice-title {
            font-size: 24px;
            font-weight: 800;
            letter-spacing: 2px;
            color: #000;
            margin: 0 0 8px 0;
          }
          .invoice-meta-item {
            font-size: 13px;
            color: #444;
            margin-bottom: 2px;
          }
          .invoice-meta-item strong {
            color: #000;
          }
          .status-badge {
            display: inline-block;
            margin-top: 8px;
            padding: 3px 14px;
            font-size: 12px;
            font-weight: 800;
            letter-spacing: 1.5px;
            text-transform: uppercase;
            border: 1.5px solid #000;
            border-radius: 4px;
            color: #000;
          }
          .billed-box {
            background-color: #f8f8f8;
            border: 1px solid #e8e8e8;
            border-radius: 8px;
            padding: 14px 18px;
            display: flex;
            justify-content: space-between;
            margin-bottom: 24px;
          }
          .box-col-left {
            width: 55%;
          }
          .box-col-right {
            width: 45%;
          }
          .box-label {
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 1px;
            color: #666;
            text-transform: uppercase;
            margin-bottom: 4px;
          }
          .box-name {
            font-size: 15px;
            font-weight: 700;
            color: #000;
            margin-bottom: 2px;
          }
          .box-sub {
            font-size: 12px;
            color: #444;
          }
          table.items-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
          }
          table.items-table th {
            background-color: #000;
            color: #fff;
            padding: 10px 8px;
            font-size: 11px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }
          table.items-table td {
            vertical-align: middle;
          }
          .summary-row {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 30px;
          }
          .summary-left {
            width: 52%;
          }
          .summary-right {
            width: 42%;
          }
          .words-block {
            margin-bottom: 16px;
          }
          .words-text {
            font-size: 13px;
            font-style: italic;
            color: #000;
            margin-top: 2px;
          }
          .payment-block {
            font-size: 12px;
            color: #333;
          }
          .totals-table {
            width: 100%;
            font-size: 13px;
          }
          .totals-table td {
            padding: 3px 0;
          }
          .totals-table .val {
            text-align: right;
            font-variant-numeric: tabular-nums;
          }
          .total-paid-bar {
            background-color: #000;
            color: #fff;
            padding: 10px 14px;
            border-radius: 4px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 15px;
            font-weight: 700;
            margin-top: 10px;
          }
          .footer-section {
            margin-top: 48px;
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
            padding-top: 16px;
            page-break-inside: avoid;
          }
          .thank-you {
            font-size: 12px;
            color: #444;
            max-width: 60%;
          }
          .sign-block {
            text-align: right;
          }
          .sign-line {
            display: inline-block;
            width: 180px;
            border-top: 1px solid #000;
            margin-bottom: 6px;
          }
          .sign-for {
            font-size: 11px;
            color: #444;
          }
          .sign-title {
            font-size: 12px;
            font-weight: 700;
            color: #000;
          }
        </style>
      </head>
      <body>
        <div class="invoice-container">
          <!-- Top Header -->
          <div class="header-row">
            <div>
              <div class="biz-brand">${businessName}</div>
              ${address ? `<div class="biz-info">${address}</div>` : ""}
              ${phone || email ? `<div class="biz-info">${[phone ? `Ph: ${phone}` : "", email].filter(Boolean).join("  |  ")}</div>` : ""}
              ${gstin ? `<div class="biz-gstin">GSTIN: ${gstin.toUpperCase()}</div>` : ""}
            </div>

            <div class="invoice-title-block">
              <div class="invoice-title">TAX INVOICE</div>
              <div class="invoice-meta-item">Invoice No.: <strong>${invoice.invoiceNumber}</strong></div>
              <div class="invoice-meta-item">Date: <strong>${invoiceDate}</strong></div>
              <div>
                <span class="status-badge">${invoice.paymentStatus.toUpperCase()}</span>
              </div>
            </div>
          </div>

          <!-- Billed To & Service Details Box -->
          <div class="billed-box">
            <div class="box-col-left">
              <div class="box-label">BILLED TO</div>
              <div class="box-name">${invoice.customerName || "Walk-in Customer"}</div>
              ${invoice.customerPhone ? `<div class="box-sub">Ph: ${invoice.customerPhone}</div>` : ""}
            </div>

            <div class="box-col-right">
              <div class="box-label">SERVICE DETAILS</div>
              <div class="box-sub">Date: ${invoiceDate}</div>
              ${invoice.therapist ? `<div class="box-sub">Therapist: ${invoice.therapist}</div>` : ""}
              ${invoice.bookingId ? `<div class="box-sub">Booking: BK${String(invoice.bookingId).padStart(3, "0")}</div>` : ""}
            </div>
          </div>

          <!-- Items Table -->
          <table class="items-table">
            <thead>
              <tr>
                <th style="width: 5%; text-align: center;">#</th>
                <th style="width: 45%;">DESCRIPTION</th>
                <th style="width: 15%; text-align: center;">SAC</th>
                <th style="width: 10%; text-align: center;">QTY</th>
                <th style="width: 12%; text-align: right;">RATE</th>
                <th style="width: 13%; text-align: right;">AMOUNT</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>

          <!-- Totals and Payment Summary -->
          <div class="summary-row">
            <div class="summary-left">
              <div class="words-block">
                <div class="box-label">AMOUNT IN WORDS</div>
                <div class="words-text">${words}</div>
              </div>

              <div class="payment-block">
                <div class="box-label">PAYMENT</div>
                <div>${isPaid ? `Received via ${invoice.paymentMethod || "UPI"} on ${paidDateTime}` : "Payment Pending"}</div>
              </div>
            </div>

            <div class="summary-right">
              <table class="totals-table">
                <tbody>
                  <tr>
                    <td>Subtotal</td>
                    <td class="val">₹${formatINR(invoice.subtotal)}</td>
                  </tr>
                  ${
                    invoice.discount
                      ? `<tr>
                          <td>Discount</td>
                          <td class="val">-₹${formatINR(invoice.discount)}</td>
                        </tr>`
                      : ""
                  }
                  ${
                    gstRate > 0
                      ? `<tr>
                          <td>Taxable Value</td>
                          <td class="val">₹${formatINR(invoice.taxableAmount)}</td>
                        </tr>
                        <tr>
                          <td>CGST @ ${halfGstRate}%</td>
                          <td class="val">₹${formatINR(invoice.cgst)}</td>
                        </tr>
                        <tr>
                          <td>SGST @ ${halfGstRate}%</td>
                          <td class="val">₹${formatINR(invoice.sgst)}</td>
                        </tr>`
                      : ""
                  }
                  ${
                    invoice.roundOff !== 0
                      ? `<tr>
                          <td>Round off</td>
                          <td class="val">${invoice.roundOff > 0 ? "+" : ""}${formatINR(invoice.roundOff)}</td>
                        </tr>`
                      : ""
                  }
                </tbody>
              </table>

              <div class="total-paid-bar">
                <span>${isPaid ? "TOTAL PAID" : "TOTAL PAYABLE"}</span>
                <span>₹${formatINR(invoice.total)}</span>
              </div>
            </div>
          </div>

          <!-- Bottom Footer -->
          <div class="footer-section">
            <div class="thank-you">
              ${footerNote}
            </div>

            <div class="sign-block">
              <div class="sign-line"></div>
              <div class="sign-for">For ${businessName}</div>
              <div class="sign-title">Authorised Signatory</div>
            </div>
          </div>
        </div>

        <script>
          window.onload = function() {
            window.print();
            setTimeout(function() {
              window.close();
            }, 600);
          };
        </script>
      </body>
    </html>
  `;

  const printWin = window.open("", "_blank", "width=850,height=950");
  if (printWin) {
    printWin.document.open();
    printWin.document.write(printHtml);
    printWin.document.close();
  }
}
