"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Settings, Check, Loader2, Store, QrCode, Info } from "lucide-react";
import { BillingSettings } from "@/models/types";
import { paymentsService } from "../actions/payments-actions";

interface BillingSettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: (settings: BillingSettings) => void;
}

export function BillingSettingsDialog({
  open,
  onOpenChange,
  onSaved,
}: BillingSettingsDialogProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<BillingSettings>({
    businessName: "Ira Luxury Spa",
    upiId: "iraspa@upi",
    gstin: "",
    address: "",
    phone: "",
    defaultGstRate: 18,
    gstInclusive: true,
  });

  // Additional Flutter parity fields
  const [upiPayeeName, setUpiPayeeName] = useState("Ira Luxury Spa");
  const [email, setEmail] = useState("");
  const [invoicePrefix, setInvoicePrefix] = useState("INV");
  const [startingInvoiceNumber, setStartingInvoiceNumber] = useState<number>(945);
  const [sacCode, setSacCode] = useState("999722");
  const [footerNote, setFooterNote] = useState("Thank you for visiting Ira Luxury Spa!");
  const [bankAccountHolder, setBankAccountHolder] = useState("");
  const [bankName, setBankName] = useState("");
  const [bankAccountNo, setBankAccountNo] = useState("");
  const [bankBranchIfsc, setBankBranchIfsc] = useState("");

  useEffect(() => {
    if (open) {
      loadSettings();
    }
  }, [open]);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const data = await paymentsService.getBillingSettings();
      setSettings(data);
      if (data.upiPayeeName) setUpiPayeeName(data.upiPayeeName);
      else if (data.businessName) setUpiPayeeName(data.businessName);
      if (data.email) setEmail(data.email);
      if (data.invoicePrefix) setInvoicePrefix(data.invoicePrefix);
      if (data.startingInvoiceNumber) setStartingInvoiceNumber(data.startingInvoiceNumber);
      if (data.sacCode) setSacCode(data.sacCode);
      if (data.footerNote) setFooterNote(data.footerNote);
      setBankAccountHolder(data.bankAccountHolder || "");
      setBankName(data.bankName || "");
      setBankAccountNo(data.bankAccountNo || "");
      setBankBranchIfsc(data.bankBranchIfsc || "");
    } catch {
      // Use defaults
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const saved = await paymentsService.saveBillingSettings({
        ...settings,
        upiPayeeName,
        email,
        invoicePrefix,
        startingInvoiceNumber: Number(startingInvoiceNumber) || 945,
        sacCode,
        footerNote,
        bankAccountHolder: bankAccountHolder.trim(),
        bankName: bankName.trim(),
        bankAccountNo: bankAccountNo.trim(),
        bankBranchIfsc: bankBranchIfsc.trim(),
      });
      if (onSaved) onSaved(saved);
      onOpenChange(false);
    } catch (err) {
      console.error("Failed to save billing settings", err);
    } finally {
      setSaving(false);
    }
  };

  // Generate UPI QR preview link
  const upiQrData = settings.upiId
    ? `upi://pay?pa=${encodeURIComponent(settings.upiId)}&pn=${encodeURIComponent(
        upiPayeeName || settings.businessName
      )}&am=1&cu=INR&tn=Test%20Verification`
    : "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="!max-w-[720px] !w-[95vw] sm:!max-w-[720px] p-0 overflow-hidden bg-card border-border text-foreground shadow-2xl rounded-2xl">
        <DialogHeader className="p-6 pb-4 border-b border-border bg-card">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl border border-border bg-secondary/50 text-foreground">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-heading font-semibold text-foreground">
                Billing & UPI Settings
              </DialogTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                Configure your business details, UPI payment QR codes, and default invoice options
              </p>
            </div>
          </div>
        </DialogHeader>

        {loading ? (
          <div className="p-12 flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="p-6 space-y-6 text-sm max-h-[75vh] overflow-y-auto">
            {/* 1. UPI Collection Section with Live QR Preview */}
            <div className="space-y-3">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                1. UPI Collection & Dynamic QR
              </span>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl border border-border bg-card shadow-2xs items-center">
                <div className="md:col-span-2 space-y-3">
                  <div className="space-y-1">
                    <Label className="text-xs text-foreground font-medium">UPI ID (VPA)</Label>
                    <Input
                      value={settings.upiId || ""}
                      onChange={(e) =>
                        setSettings({ ...settings, upiId: e.target.value })
                      }
                      className="bg-background border-border text-foreground font-mono text-xs"
                      placeholder="e.g. yourspa@okhdfcbank"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-foreground font-medium">Payee Name in UPI App</Label>
                    <Input
                      value={upiPayeeName}
                      onChange={(e) => setUpiPayeeName(e.target.value)}
                      className="bg-background border-border text-foreground text-xs"
                      placeholder="e.g. Ira Luxury Spa"
                    />
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Tip: Use the merchant UPI ID linked to your soundbox for instant voice confirmation alerts.
                  </p>
                </div>

                {/* QR Preview Box */}
                <div className="flex flex-col items-center justify-center p-3 rounded-xl border border-border bg-secondary/40 text-center">
                  {settings.upiId ? (
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(
                        upiQrData
                      )}`}
                      alt="UPI QR Code"
                      className="w-24 h-24 rounded-lg bg-white p-1 border border-border"
                    />
                  ) : (
                    <div className="w-24 h-24 rounded-lg border border-dashed border-border flex flex-col items-center justify-center text-muted-foreground text-[10px]">
                      <QrCode className="w-6 h-6 mb-1 opacity-40" />
                      QR Preview
                    </div>
                  )}
                  <span className="text-[10px] text-muted-foreground mt-1.5 font-medium">
                    Test ₹1 QR
                  </span>
                </div>
              </div>
            </div>

            {/* 2. Invoice Header Section */}
            <div className="space-y-3">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                2. Invoice Header & Business Identity
              </span>
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label className="text-xs text-foreground font-medium">Business / Spa Name</Label>
                  <Input
                    value={settings.businessName}
                    onChange={(e) =>
                      setSettings({ ...settings, businessName: e.target.value })
                    }
                    className="bg-background border-border text-foreground"
                    placeholder="e.g. Ira Luxury Spa"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs text-foreground font-medium">Full Address (For Invoices)</Label>
                  <Input
                    value={settings.address || ""}
                    onChange={(e) =>
                      setSettings({ ...settings, address: e.target.value })
                    }
                    className="bg-background border-border text-foreground text-xs"
                    placeholder="e.g. 100 Feet Road, Indiranagar, Bengaluru"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label className="text-xs text-foreground font-medium">Contact Phone</Label>
                    <Input
                      value={settings.phone || ""}
                      onChange={(e) =>
                        setSettings({ ...settings, phone: e.target.value })
                      }
                      className="bg-background border-border text-foreground text-xs"
                      placeholder="+91 98765 43210"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-foreground font-medium">Contact Email</Label>
                    <Input
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="bg-background border-border text-foreground text-xs"
                      placeholder="info@iraspa.in"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Tax & Numbering Section */}
            <div className="space-y-3">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                3. Tax & Numbering (GST Compliance)
              </span>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="md:col-span-2 space-y-1">
                  <Label className="text-xs text-foreground font-medium">GSTIN (15 characters)</Label>
                  <Input
                    value={settings.gstin || ""}
                    onChange={(e) =>
                      setSettings({ ...settings, gstin: e.target.value.toUpperCase() })
                    }
                    className="bg-background border-border text-foreground font-mono text-xs uppercase"
                    placeholder="29AAAAA0000A1Z5"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs text-foreground font-medium">Default GST %</Label>
                  <Input
                    type="number"
                    value={settings.defaultGstRate}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        defaultGstRate: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="bg-background border-border text-foreground text-xs"
                    min="0"
                    max="100"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs text-foreground font-medium">SAC Code</Label>
                  <Input
                    value={sacCode}
                    onChange={(e) => setSacCode(e.target.value)}
                    className="bg-background border-border text-foreground font-mono text-xs"
                    placeholder="999722"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div className="space-y-1">
                  <Label className="text-xs text-foreground font-medium">Invoice Prefix</Label>
                  <Input
                    value={invoicePrefix}
                    onChange={(e) => setInvoicePrefix(e.target.value.toUpperCase())}
                    className="bg-background border-border text-foreground font-mono text-xs uppercase"
                    placeholder="INV or IRA"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    Format: {invoicePrefix}-26/27-{startingInvoiceNumber}
                  </p>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs text-foreground font-medium">Starting Number</Label>
                  <Input
                    type="number"
                    value={startingInvoiceNumber}
                    onChange={(e) => setStartingInvoiceNumber(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    className="bg-background border-border text-foreground font-mono text-xs"
                    placeholder="945"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    Next bill will be #{startingInvoiceNumber}
                  </p>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs text-foreground font-medium">Receipt Footer Note</Label>
                  <Input
                    value={footerNote}
                    onChange={(e) => setFooterNote(e.target.value)}
                    className="bg-background border-border text-foreground text-xs"
                    placeholder="e.g. Thank you for your visit!"
                  />
                </div>
              </div>

              {/* Company's Bank Details (printed on Invoice footer) */}
              <div className="pt-2 border-t border-border space-y-3">
                <p className="text-xs font-semibold text-foreground">
                  Company&apos;s Bank Details (Invoice Footer)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs text-foreground font-medium">A/c Holder&apos;s Name</Label>
                    <Input
                      value={bankAccountHolder}
                      onChange={(e) => setBankAccountHolder(e.target.value)}
                      className="bg-background border-border text-foreground text-xs"
                      placeholder="e.g. IRA SPA PRIVATE LIMITED"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-foreground font-medium">Bank Name</Label>
                    <Input
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="bg-background border-border text-foreground text-xs"
                      placeholder="e.g. HDFC Bank Current A/c"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-foreground font-medium">A/c No.</Label>
                    <Input
                      value={bankAccountNo}
                      onChange={(e) => setBankAccountNo(e.target.value)}
                      className="bg-background border-border text-foreground font-mono text-xs"
                      placeholder="e.g. 013321010000214"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-foreground font-medium">Branch &amp; IFS Code</Label>
                    <Input
                      value={bankBranchIfsc}
                      onChange={(e) => setBankBranchIfsc(e.target.value)}
                      className="bg-background border-border text-foreground font-mono text-xs"
                      placeholder="e.g. Pandeshwar & HDFC0001234"
                    />
                  </div>
                </div>
              </div>

              {/* UPI & Billing Info Callout Banner matching screenshot */}
              <div className="flex items-center gap-3 p-3.5 rounded-xl border border-border bg-secondary/30 text-xs text-foreground">
                <Info className="w-4 h-4 shrink-0 text-muted-foreground" />
                <span>
                  Set up your UPI ID once to generate QR codes with the amount pre-filled. Tap to set up →
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="p-4 px-6 border-t border-border bg-card flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="text-xs h-10 px-5 rounded-xl border-border bg-card text-foreground hover:bg-secondary font-medium"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={saving || loading}
            className="text-xs h-10 px-6 rounded-xl bg-foreground text-background hover:bg-foreground/90 font-semibold shadow-2xs"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Check className="w-4 h-4 mr-2" />
            )}
            Save Settings
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
