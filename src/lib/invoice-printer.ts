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
 * Generates and triggers print for an A4 Tally-style Non-GST Customer Bill.
 */
export function printA4Invoice(invoice: Invoice, settings?: BillingSettings): void {
  openTallyPrintWindow(invoice, settings, false);
}

/**
 * Generates and triggers print for the A4 Tally-style GST Tax Invoice
 * with Ira Spa logo, GSTIN, and full CGST/SGST breakdown.
 */
export function printA4GstInvoice(invoice: Invoice, settings?: BillingSettings): void {
  openTallyPrintWindow(invoice, settings, true);
}

function openTallyPrintWindow(
  invoice: Invoice,
  settings: BillingSettings | undefined,
  isGst: boolean
): void {
  const businessName =
    settings?.businessName && settings.businessName !== "Spa Management"
      ? settings.businessName.toUpperCase()
      : "IRA SPA PRIVATE LIMITED";
  const address = settings?.address || "Mangalore, Dakshina Kannada, Karnataka";
  const phone = settings?.phone || "7022865999";
  const email = settings?.email || "customercare@iraspa.in";
  const gstin = settings?.gstin || "29ACFFA5353F1ZF";
  const sacCode = settings?.sacCode || "999722";
  const logoUrl =
    "https://www.iraspa.in/_astro/logo.Dx6K46Uf_ZsIHmH.webp?dpl=dpl_Ejtpc48tcR5AYJYsEYRh21CA3uMr";

  const rawFooter = settings?.footerNote || "";
  const isLegacyWarrantyNote =
    /manufacturing\s*defects|guaranteed\s*for\s*25\s*years/i.test(rawFooter);
  const footerNote =
    rawFooter && !isLegacyWarrantyNote
      ? rawFooter
      : "Thank you for visiting Ira Spa. We look forward to welcoming you again.";

  const isPaid = invoice.paymentStatus === "paid";
  const invoiceDate = formatDate(invoice.createdAt || invoice.serviceDate);

  const gstRate = invoice.gstRate > 0 ? invoice.gstRate : 18;
  const halfGstRate = (gstRate / 2).toFixed(0);
  const taxableValue =
    invoice.taxableAmount ?? Math.max(0, invoice.subtotal - (invoice.discount || 0));
  const cgstAmount = isGst
    ? invoice.cgst > 0
      ? invoice.cgst
      : Math.round(taxableValue * (Number(halfGstRate) / 100))
    : 0;
  const sgstAmount = isGst
    ? invoice.sgst > 0
      ? invoice.sgst
      : Math.round(taxableValue * (Number(halfGstRate) / 100))
    : 0;
  const totalTax = cgstAmount + sgstAmount;
  const grandTotal = isGst
    ? invoice.gstRate > 0
      ? invoice.total
      : taxableValue + totalTax
    : Math.max(0, invoice.subtotal - (invoice.discount || 0));

  const rowsHtml = invoice.items
    .map((item, idx) => {
      const itemSac = item.sac || sacCode;
      return `
        <tr class="item-row">
          <td class="col-sl">${idx + 1}</td>
          <td class="col-desc"><strong>${item.description || "Spa Treatment"}</strong></td>
          ${isGst ? `<td class="col-sac">${itemSac}</td>` : ""}
          <td class="col-qty">${item.qty}</td>
          <td class="col-rate">${formatINR(item.rate)}</td>
          <td class="col-per"></td>
          <td class="col-amt"><strong>${formatINR(item.amount)}</strong></td>
        </tr>
      `;
    })
    .join("");

  const totalWords = amountInWords(grandTotal).replace(/^Rupees\s+/i, "INR ");
  const taxWords = amountInWords(totalTax).replace(/^Rupees\s+/i, "INR ");
  const docTitle = isGst ? "TAX INVOICE" : "BILL";

  const printHtml = `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <title>${docTitle} - ${invoice.invoiceNumber}</title>
        <style>
          @page {
            size: A4 portrait;
            margin: 0;
          }
          * {
            box-sizing: border-box;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body {
            font-family: Arial, Helvetica, sans-serif;
            color: #000;
            background: #fff;
            margin: 0;
            padding: 12mm 14mm;
            font-size: 11px;
            line-height: 1.35;
          }
          .page-title {
            text-align: center;
            font-size: 14px;
            font-weight: 700;
            letter-spacing: 0.5px;
            margin: 0 0 8px 0;
            text-transform: uppercase;
          }
          .invoice-box {
            width: 100%;
            border: 1.5px solid #000;
          }
          .top-grid {
            display: table;
            width: 100%;
            table-layout: fixed;
            border-bottom: 1px solid #000;
          }
          .top-left {
            display: table-cell;
            width: 52%;
            vertical-align: top;
            border-right: 1px solid #000;
          }
          .top-right {
            display: table-cell;
            width: 48%;
            vertical-align: top;
          }
          .company-block {
            padding: 8px 10px;
            border-bottom: 1px solid #000;
            display: flex;
            align-items: flex-start;
            gap: 10px;
          }
          .company-logo {
            width: 54px;
            height: 54px;
            border: 1px solid #d4d4d4;
            border-radius: 6px;
            padding: 4px;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            background: #fff;
            overflow: hidden;
          }
          .company-logo img {
            width: 100%;
            height: 100%;
            object-fit: contain;
          }
          .company-name {
            font-size: 12px;
            font-weight: 700;
            margin-bottom: 2px;
            text-transform: uppercase;
          }
          .company-meta {
            font-size: 10.5px;
            line-height: 1.35;
          }
          .buyer-block {
            padding: 8px 10px;
            min-height: 82px;
          }
          .label-muted {
            font-size: 10px;
            color: #222;
          }
          .buyer-name {
            font-size: 12px;
            font-weight: 700;
            margin: 2px 0;
          }
          table.meta-table {
            width: 100%;
            border-collapse: collapse;
          }
          table.meta-table td {
            width: 50%;
            padding: 5px 8px;
            border-bottom: 1px solid #000;
            border-right: 1px solid #000;
            vertical-align: top;
            font-size: 10.5px;
          }
          table.meta-table td:last-child {
            border-right: none;
          }
          table.meta-table tr:last-child td {
            border-bottom: none;
          }
          .meta-val {
            font-weight: 700;
            font-size: 11px;
            margin-top: 2px;
          }
          table.items-table {
            width: 100%;
            border-collapse: collapse;
            table-layout: fixed;
          }
          table.items-table th {
            border-bottom: 1px solid #000;
            border-right: 1px solid #000;
            padding: 6px 6px;
            font-size: 10.5px;
            font-weight: 700;
            text-align: center;
            background: #f5f5f5;
          }
          table.items-table th:last-child {
            border-right: none;
          }
          table.items-table td {
            border-right: 1px solid #000;
            padding: 6px 8px;
            vertical-align: top;
            font-size: 11px;
          }
          table.items-table td:last-child {
            border-right: none;
          }
          .col-sl { width: 7%; text-align: center; }
          .col-desc { width: ${isGst ? "43%" : "53%"}; text-align: left; }
          .col-sac { width: 11%; text-align: center; font-family: monospace; }
          .col-qty { width: 8%; text-align: center; }
          .col-rate { width: 11%; text-align: right; }
          .col-per { width: 6%; text-align: center; }
          .col-amt { width: 14%; text-align: right; font-variant-numeric: tabular-nums; }
          .tax-line td {
            padding-top: 4px;
            padding-bottom: 4px;
          }
          .spacer-row td {
            height: 110px;
          }
          .total-row td {
            border-top: 1px solid #000;
            border-bottom: 1px solid #000;
            padding: 6px 8px;
            font-weight: 700;
            font-size: 12px;
          }
          .words-bar {
            padding: 6px 10px;
            border-bottom: 1px solid #000;
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
          }
          .words-val {
            font-weight: 700;
            font-size: 11px;
            margin-top: 2px;
          }
          table.tax-summary {
            width: 100%;
            border-collapse: collapse;
            border-bottom: 1px solid #000;
          }
          table.tax-summary th,
          table.tax-summary td {
            border-right: 1px solid #000;
            border-bottom: 1px solid #000;
            padding: 4px 6px;
            font-size: 10px;
            text-align: right;
          }
          table.tax-summary th:last-child,
          table.tax-summary td:last-child {
            border-right: none;
          }
          table.tax-summary tr:last-child td {
            border-bottom: none;
            font-weight: 700;
          }
          table.tax-summary th {
            text-align: center;
            font-weight: 700;
            background: #f5f5f5;
          }
          .tax-words-bar {
            padding: 6px 10px;
            border-bottom: 1px solid #000;
            font-size: 10.5px;
          }
          .bottom-grid {
            display: table;
            width: 100%;
            table-layout: fixed;
          }
          .bottom-left {
            display: table-cell;
            width: 58%;
            padding: 8px 10px;
            vertical-align: top;
          }
          .bottom-right {
            display: table-cell;
            width: 42%;
            border-left: 1px solid #000;
            padding: 8px 10px;
            vertical-align: bottom;
            text-align: right;
            height: 85px;
          }
          .sign-company {
            font-weight: 700;
            font-size: 10.5px;
            margin-bottom: 34px;
          }
          .sign-auth {
            font-size: 10.5px;
          }
        </style>
      </head>
      <body>
        <div class="page-title">${docTitle}</div>

        <div class="invoice-box">
          <div class="top-grid">
            <div class="top-left">
              <div class="company-block">
                <div class="company-logo">
                  <img src="${logoUrl}" alt="${businessName} Logo" />
                </div>
                <div>
                  <div class="company-name">${businessName}</div>
                  <div class="company-meta">
                    ${address}<br/>
                    ${isGst ? `<strong>GSTIN/UIN:</strong> ${gstin.toUpperCase()}<br/>State Name : Karnataka, Code : 29<br/>` : ""}
                    ${phone ? `Contact : ${phone}<br/>` : ""}
                    ${email ? `E-Mail : ${email}` : ""}
                  </div>
                </div>
              </div>

              <div class="buyer-block">
                <div class="label-muted">Buyer (Bill to)</div>
                <div class="buyer-name">${invoice.customerName || "Walk-in Customer"}</div>
                ${invoice.customerPhone ? `<div class="company-meta">Phone : ${invoice.customerPhone}</div>` : ""}
                <div class="company-meta">State Name : Karnataka, Code : 29</div>
              </div>
            </div>

            <div class="top-right">
              <table class="meta-table">
                <tr>
                  <td>
                    <div class="label-muted">Invoice No.</div>
                    <div class="meta-val">${invoice.invoiceNumber}</div>
                  </td>
                  <td>
                    <div class="label-muted">Dated</div>
                    <div class="meta-val">${invoiceDate}</div>
                  </td>
                </tr>
                <tr>
                  <td>
                    <div class="label-muted">Mode/Terms of Payment</div>
                    <div class="meta-val">${invoice.paymentMethod || "UPI"} (${isPaid ? "Paid" : "Unpaid"})</div>
                  </td>
                  <td>
                    <div class="label-muted">Booking Ref.</div>
                    <div class="meta-val">${invoice.bookingId ? `BK-${String(invoice.bookingId).padStart(4, "0")}` : "-"}</div>
                  </td>
                </tr>
                <tr>
                  <td colspan="2">
                    <div class="label-muted">Service Category</div>
                    <div class="meta-val">${isGst ? `Spa &amp; Wellness Services (SAC ${sacCode})` : "Spa &amp; Wellness Services"}</div>
                  </td>
                </tr>
              </table>
            </div>
          </div>

          <table class="items-table">
            <thead>
              <tr>
                <th class="col-sl">Sl No.</th>
                <th class="col-desc" style="text-align: left;">Particulars</th>
                ${isGst ? `<th class="col-sac">HSN/SAC</th>` : ""}
                <th class="col-qty">Quantity</th>
                <th class="col-rate">Rate</th>
                <th class="col-per">per</th>
                <th class="col-amt">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
              ${
                invoice.discount
                  ? `<tr class="tax-line">
                      <td class="col-sl"></td>
                      <td class="col-desc" style="text-align: right;"><em>Discount</em></td>
                      ${isGst ? `<td class="col-sac"></td>` : ""}
                      <td class="col-qty"></td>
                      <td class="col-rate"></td>
                      <td class="col-per"></td>
                      <td class="col-amt">-${formatINR(invoice.discount)}</td>
                    </tr>`
                  : ""
              }
              ${
                isGst
                  ? `<tr class="tax-line">
                      <td class="col-sl"></td>
                      <td class="col-desc" style="text-align: right;"><strong>Output CGST @ ${halfGstRate}%</strong></td>
                      <td class="col-sac"></td>
                      <td class="col-qty"></td>
                      <td class="col-rate">${halfGstRate}</td>
                      <td class="col-per">%</td>
                      <td class="col-amt"><strong>${formatINR(cgstAmount)}</strong></td>
                    </tr>
                    <tr class="tax-line">
                      <td class="col-sl"></td>
                      <td class="col-desc" style="text-align: right;"><strong>Output SGST @ ${halfGstRate}%</strong></td>
                      <td class="col-sac"></td>
                      <td class="col-qty"></td>
                      <td class="col-rate">${halfGstRate}</td>
                      <td class="col-per">%</td>
                      <td class="col-amt"><strong>${formatINR(sgstAmount)}</strong></td>
                    </tr>`
                  : ""
              }
              <tr class="spacer-row">
                <td class="col-sl"></td>
                <td class="col-desc"></td>
                ${isGst ? `<td class="col-sac"></td>` : ""}
                <td class="col-qty"></td>
                <td class="col-rate"></td>
                <td class="col-per"></td>
                <td class="col-amt"></td>
              </tr>
              <tr class="total-row">
                <td class="col-sl"></td>
                <td class="col-desc" style="text-align: right;">Total</td>
                ${isGst ? `<td class="col-sac"></td>` : ""}
                <td class="col-qty"></td>
                <td class="col-rate"></td>
                <td class="col-per"></td>
                <td class="col-amt">₹ ${formatINR(grandTotal)}</td>
              </tr>
            </tbody>
          </table>

          <div class="words-bar">
            <div>
              <div class="label-muted">Amount Chargeable (in words)</div>
              <div class="words-val">${totalWords}</div>
            </div>
            <div class="label-muted" style="font-style: italic;">E. &amp; O.E</div>
          </div>

          ${
            isGst
              ? `<table class="tax-summary">
            <thead>
              <tr>
                <th rowspan="2" style="width: 16%;">SAC</th>
                <th rowspan="2" style="width: 22%;">Taxable Value</th>
                <th colspan="2">CGST</th>
                <th colspan="2">SGST/UTGST</th>
                <th rowspan="2" style="width: 18%;">Total Tax Amount</th>
              </tr>
              <tr>
                <th>Rate</th>
                <th>Amount</th>
                <th>Rate</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="text-align: center; font-family: monospace;">${sacCode}</td>
                <td>${formatINR(taxableValue)}</td>
                <td>${halfGstRate}%</td>
                <td>${formatINR(cgstAmount)}</td>
                <td>${halfGstRate}%</td>
                <td>${formatINR(sgstAmount)}</td>
                <td>${formatINR(totalTax)}</td>
              </tr>
              <tr>
                <td style="text-align: right;">Total:</td>
                <td>${formatINR(taxableValue)}</td>
                <td></td>
                <td>${formatINR(cgstAmount)}</td>
                <td></td>
                <td>${formatINR(sgstAmount)}</td>
                <td>${formatINR(totalTax)}</td>
              </tr>
            </tbody>
          </table>
          <div class="tax-words-bar">
            <span class="label-muted">Tax Amount (in words) : </span>
            <strong>${taxWords}</strong>
          </div>`
              : ""
          }

          <div class="bottom-grid">
            <div class="bottom-left">
              <div style="font-style: italic; font-weight: 700; margin-bottom: 3px;">Remarks:</div>
              <div class="company-meta">${footerNote}</div>
            </div>
            <div class="bottom-right">
              ${
                settings?.bankAccountHolder ||
                settings?.bankName ||
                settings?.bankAccountNo ||
                settings?.bankBranchIfsc
                  ? `<div style="text-align: left; font-size: 9.5px; line-height: 1.4; margin-bottom: 10px; border-bottom: 1px solid #d4d4d4; padding-bottom: 6px;">
                      <div style="font-weight: 700; margin-bottom: 2px;">Company's Bank Details</div>
                      ${settings.bankAccountHolder ? `<div>A/c Holder's Name : <strong>${settings.bankAccountHolder}</strong></div>` : ""}
                      ${settings.bankName ? `<div>Bank Name : <strong>${settings.bankName}</strong></div>` : ""}
                      ${settings.bankAccountNo ? `<div>A/c No. : <strong>${settings.bankAccountNo}</strong></div>` : ""}
                      ${settings.bankBranchIfsc ? `<div>Branch &amp; IFS Code : <strong>${settings.bankBranchIfsc}</strong></div>` : ""}
                    </div>`
                  : ""
              }
              <div class="sign-company">for ${businessName}</div>
              <div class="sign-auth">Authorised Signatory</div>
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
