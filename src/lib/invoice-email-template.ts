export interface InvoiceEmailTemplateData {
  businessName: string;
  customerName: string;
  invoiceNumber: string;
  dateStr: string;
  totalFormatted: string;
  paymentStatus: string;
  paymentMethod?: string;
  introText?: string;
  summaryLabel?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildInvoiceEmailHtml(
  data: InvoiceEmailTemplateData
): string {
  const businessName = escapeHtml(data.businessName || "Ira Spa");
  const customerName = escapeHtml(data.customerName || "Guest");
  const invoiceNumber = escapeHtml(data.invoiceNumber || "");
  const dateStr = escapeHtml(data.dateStr || "");
  const totalFormatted = escapeHtml(data.totalFormatted || "");
  const isPaid = data.paymentStatus.toLowerCase() === "paid";
  const statusText = isPaid
    ? `Paid${data.paymentMethod ? ` via ${escapeHtml(data.paymentMethod)}` : ""}`
    : "Payment Pending";
  const summaryLabel = escapeHtml(data.summaryLabel || "Invoice Number");
  const introHtml = data.introText
    ? escapeHtml(data.introText)
    : `Thank you for visiting <strong>${businessName}</strong>. Your invoice is attached to this email as a PDF for your records.`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Invoice ${invoiceNumber}</title>
</head>
<body style="margin:0;padding:0;background-color:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#18181b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#ffffff;padding:24px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e4e4e7;">
          <!-- Charcoal Header with Centered Logo -->
          <tr>
            <td align="center" style="background-color:#262626;padding:24px;">
              <img src="https://www.iraspa.in/_astro/logo.Dx6K46Uf_ZsIHmH.webp?dpl=dpl_Ejtpc48tcR5AYJYsEYRh21CA3uMr" alt="${businessName}" height="56" style="display:block;height:56px;width:auto;border:0;color:#e8d27c;font-size:20px;font-weight:700;" />
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="background-color:#ffffff;padding:32px 28px;">
              <p style="margin:0 0 12px 0;font-size:16px;font-weight:600;color:#18181b;">
                Hi ${customerName},
              </p>
              <p style="margin:0 0 24px 0;font-size:14px;line-height:1.6;color:#52525b;">
                ${introHtml}
              </p>

              <!-- Invoice Summary Box -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#ffffff;border:1px solid #e4e4e7;border-radius:8px;margin-bottom:24px;">
                <tr>
                  <td style="padding:16px 20px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                      <tr>
                        <td style="padding:6px 0;font-size:13px;color:#71717a;">${summaryLabel}</td>
                        <td align="right" style="padding:6px 0;font-size:13px;font-weight:600;color:#18181b;font-family:monospace;">${invoiceNumber}</td>
                      </tr>
                      <tr>
                        <td style="padding:6px 0;font-size:13px;color:#71717a;">Date</td>
                        <td align="right" style="padding:6px 0;font-size:13px;font-weight:500;color:#18181b;">${dateStr}</td>
                      </tr>
                      <tr>
                        <td style="padding:6px 0;font-size:13px;color:#71717a;">Status</td>
                        <td align="right" style="padding:6px 0;font-size:13px;font-weight:600;color:${isPaid ? "#059669" : "#d97706"};">${statusText}</td>
                      </tr>
                      <tr>
                        <td style="padding:12px 0 4px 0;border-top:1px solid #e4e4e7;font-size:14px;font-weight:600;color:#18181b;">Total Amount</td>
                        <td align="right" style="padding:12px 0 4px 0;border-top:1px solid #e4e4e7;font-size:16px;font-weight:700;color:#18181b;">${totalFormatted}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <p style="margin:0;font-size:13px;line-height:1.6;color:#71717a;">
                If you have any questions about this bill, please reply to this email or contact our reception desk. We look forward to welcoming you again soon.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="background-color:#ffffff;padding:16px 24px;border-top:1px solid #e4e4e7;">
              <p style="margin:0;font-size:12px;color:#71717a;">
                ${businessName}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
