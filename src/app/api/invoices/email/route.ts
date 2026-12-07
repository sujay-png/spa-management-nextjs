import { NextResponse } from "next/server";
import { buildInvoiceEmailHtml } from "@/lib/invoice-email-template";

interface EmailInvoiceRequest {
  to?: string;
  subject?: string;
  text?: string;
  fileName?: string;
  pdfBase64?: string;
  businessName?: string;
  customerName?: string;
  invoiceNumber?: string;
  dateStr?: string;
  totalFormatted?: string;
  paymentStatus?: string;
  paymentMethod?: string;
  introText?: string;
  summaryLabel?: string;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as EmailInvoiceRequest;
    const to = body.to?.trim();
    const subject = body.subject?.trim() || "Your Spa Invoice";
    const text = body.text?.trim() || "Please find your invoice attached.";
    const fileName = body.fileName?.trim() || "invoice.pdf";
    const pdfBase64 = body.pdfBase64?.trim();

    if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      return NextResponse.json(
        { error: "Please enter a valid recipient email address." },
        { status: 400 }
      );
    }

    if (!pdfBase64) {
      return NextResponse.json(
        { error: "Missing invoice PDF payload." },
        { status: 400 }
      );
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "Email service is not configured. Add RESEND_API_KEY to .env.local and restart the server.",
        },
        { status: 500 }
      );
    }

    const from =
      process.env.RESEND_FROM_EMAIL || "Ira Spa <onboarding@resend.dev>";

    const attachments: {
      filename: string;
      content: string;
    }[] = [
      {
        filename: fileName,
        content: pdfBase64,
      },
    ];

    const html = buildInvoiceEmailHtml({
      businessName: body.businessName || "Ira Spa",
      customerName: body.customerName || "Guest",
      invoiceNumber: body.invoiceNumber || "",
      dateStr: body.dateStr || new Date().toLocaleDateString("en-IN"),
      totalFormatted: body.totalFormatted || "",
      paymentStatus: body.paymentStatus || "paid",
      paymentMethod: body.paymentMethod,
      introText: body.introText,
      summaryLabel: body.summaryLabel,
    });

    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        text,
        html,
        attachments,
      }),
    });

    const data = await resendRes.json().catch(() => ({}));
    if (!resendRes.ok) {
      return NextResponse.json(
        { error: data?.message || "Failed to send email via Resend." },
        { status: resendRes.status }
      );
    }

    return NextResponse.json({ ok: true, id: data?.id });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Unexpected error sending email.",
      },
      { status: 500 }
    );
  }
}
