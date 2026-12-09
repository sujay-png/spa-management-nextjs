# Learning Log

## 2026-11-25 - Foreign Key Joins & Runtime Type Guards
- **What changed**: In `src/app/(dashboard)/dashboard/actions/dashboard-actions.ts`, joined `Customers` and added type guards to safely parse `item.services` when Supabase returns an attached relation object instead of a string.
- **Concepts learned**:
  1. Relational Joins vs. Scalar Columns: When joining Supabase tables (`services(...)`), the returned property can change from a plain string to a nested object `{ service_name, price }`.
  2. Defensive Type Checking: Calling string methods like `.toLowerCase()` on unknown data from a database join will throw runtime `TypeError` if the data shape changes; runtime `typeof` guards prevent crashes.
  3. Boundary Transformation: Always normalize database payload shapes into strict TypeScript primitives before passing them to business logic.
- **The mistake**: Assumed `item.services` would always remain a string, but the joined relation turned it into an object, causing `serviceText.toLowerCase()` to crash.
- **Open question**: Should we write explicit TypeScript interface definitions for raw PostgREST join payloads to catch property shape mismatches before runtime?

## 2026-11-25 - Dynamic Dropdown from Database Staff Table
- **What changed**: In `src/app/(dashboard)/bookings/actions/bookings-actions.ts` and `edit-booking-dialog.tsx`, added `getTherapists()` to query the staff table and replaced the freeform text input with a dynamic dropdown.
- **Concepts learned**:
  1. Dynamic Options vs. Hardcoded Inputs: Querying active database records for `<select>` options prevents typos and guarantees referential consistency.
  2. Non-Destructive Selection Preservation: Rendering the booking's current assigned value as an option if absent from the fetched list prevents data loss on stale records.
- **The mistake**: Having a plain text `<Input>` allowed users to type arbitrary names that didn't match any registered staff member.
- **Open question**: Should we link `Booking.therapist_id` as a foreign key to `Therapist.id` instead of storing therapist text names?

## 2026-11-25 - Aliasing PostgREST Joins to Prevent Column Shadowing
- **What changed**: Aliased `joined_service:services(...)` and `joined_customer:Customers(...)` in `dashboard-actions.ts` and `bookings-actions.ts`, and added `serviceNameMap` + `extractText` fallback resolution for external bookings.
- **Concepts learned**:
  1. Column Shadowing in PostgREST: When a table has a column (`Booking.services`) with the same name as a joined relation (`services(...)`), unaliased joins overwrite the scalar column with `null` if the FK is missing.
  2. Multi-Source Fallback Chains: Resolving service names from joined FK, ID map lookup, scalar `services`, and `requirements_booking` handles bookings regardless of which column external forms populate.
- **The mistake**: Unaliased `services(...)` in `.select()` wiped out the `Booking.services` text column whenever `service_id` was null on externally submitted bookings.
- **Open question**: Should we normalize external bookings from `iraspa.in` with a Postgres trigger or Edge Function so `service_id` is always populated on insert?

## 2026-11-25 - Canonical PDF Catalog Ordering & Filtering
- **What changed**: Updated `src/data/services.ts`, `services-actions.ts`, and `services/page.tsx` to match the 8 categories and 29 treatments from the Ira Spa PDF menu in exact order and remove unwanted services.
- **Concepts learned**:
  1. Canonical Reference Alignment: Using a static ordered catalog (`mockServices`) as the index reference lets us sort and filter live Supabase rows deterministically.
  2. Key Normalization: Stripping parentheticals and punctuation before matching handles minor database naming typos without losing valid rows.
- **The mistake**: `services/page.tsx` had outdated `defaultCategoryOrder` names (`"Heat & Herbal Therapy"`, `"Pedicure"`) that didn't match the PDF or `mockServices`, leaving categories unordered.
- **Open question**: Should we also clean up/delete the unwanted rows directly in the Supabase `services` table via a one-off SQL script?

## 2026-11-25 - Full Screen Kiosk Mode on Service Menu
- **What changed**: Added a Full Screen toggle in `src/app/(dashboard)/services/page.tsx` using `document.documentElement.requestFullscreen()`, `fullscreenchange` listener, and `fixed inset-0 z-40 overflow-y-auto`.
- **Concepts learned**:
  1. Fullscreen API + Portal Layering: Calling `requestFullscreen()` on `document.documentElement` instead of a nested `<div>` keeps React Portal dialogs (`z-50`) visible above the `z-40` menu overlay.
  2. Event Synchronization: Listening to `fullscreenchange` keeps React state accurate when users press `Esc`.
- **The mistake**: Assuming calling `requestFullscreen()` on an inner container is better, when it actually hides `document.body` modal portals behind the browser top layer.
- **Open question**: Should we also add a small floating Exit Full Screen pill when scrolled down so users don't have to scroll back to the header or press Esc?

## 2026-11-25 - Save Full Client Details & Immediate Payment Popup
- **What changed**: Updated `bookings-actions.ts` (`bookingDetails -> requirements_booking`), moved `<NewBillDialog>` checkout flow into `book-selected-dialog.tsx` right after saving a client, and removed the payment popup triggers from `bookings/page.tsx`.
- **Concepts learned**:
  1. Multi-Dialog Handoff: Rendering `<NewBillDialog>` outside `<Dialog open={open}>` inside a React Fragment allows closing the intake modal while immediately opening the billing modal without losing component state.
  2. Single-Write Persistence: Passing all intake fields into `Booking.requirements_booking` keeps full client context attached to the booking record.
- **The mistake**: Leaving `<NewBillDialog>` inside `bookings/page.tsx` forced staff to go to Bookings and click again to collect payment instead of billing immediately at client intake.
- **Open question**: Should we also display `booking.bookingDetails` inside `EditBookingDialog` so staff can review the client's health notes while editing an appointment?

## 2026-11-25 - Multi-Step Checkout Handoff & Fallback Merchant UPI
- **What changed**: In `book-selected-dialog.tsx`, prevented `onInvoiceCreated` from dismissing the modal during intermediate draft invoice creation. Added fallback merchant UPI in `new-bill-dialog.tsx` and restored checkout actions in `bookings/page.tsx`.
- **Concepts learned**:
  1. Callback Lifecycle vs. Modal Completion: An intermediate callback fired during a multi-step checkout (`onInvoiceCreated` when saving a draft QR invoice) must not trigger modal unmounting; modal completion belongs in `onOpenChange(false)` when the user finishes.
  2. Fallback Configurations: Setting resilient default constants for merchant identifiers guarantees that downstream UI operations (like QR creation) proceed even before setup tables are populated.
- **The mistake**: `onInvoiceCreated` called `setBillingBooking(null)` prematurely upon clicking "Generate QR", unmounting the dialog before Step 1 (QR, Pay, Change) could render.
- **Open question**: Should we auto-poll Supabase invoices in Step 1 to auto-advance to Step 2 when an external webhook confirms UPI payment?

## 2026-11-25 - Separation of Concerns: Payment Collection in Services vs Bookings
- **What changed**: Removed payment modal triggers and `<NewBillDialog>` from `bookings/page.tsx`, keeping Bookings dedicated to appointment management and intake checkout in the Service Menu.
- **Concepts learned**:
  1. Role Separation Across Views: Keeping payment checkout modals tied exclusively to reception intake / billing views prevents duplicate dialog lifecycles and keeps appointment tables focused purely on schedule management.
- **The mistake**: Re-introducing payment triggers on the bookings page added redundant checkout buttons where the user only wanted appointment status tracking.
- **Open question**: Should the payment status chip in Bookings link directly to the `/payments` page if staff needs to view settled invoices?

## 2026-11-26 - Removing Unused Flowbite Artifacts
- **What changed**: Deleted the `.flowbite-react` directory and removed `"flowbite-react"` from `package.json`.
- **Concepts learned**:
  1. Dead Dependency Pruning: Removing unused CLI boilerplate folders and package dependencies reduces project surface area and avoids conflicting Tailwind UI setup.
- **The mistake**: Leaving `.flowbite-react` in the project after standardizing on shadcn/ui.
- **Open question**: Are there any other unreferenced packages in `package.json` that can be pruned?

## 2026-11-26 - Project Structure Clean-up & Dead Code Pruning
- **What changed**: Removed 6 empty `hooks/` directories across feature routes, deleted unused legacy components (`service-card.tsx` and `services-selection-sidebar.tsx`), and deleted `tsconfig.tsbuildinfo`.
- **Concepts learned**:
  1. Collocated Architecture Integrity: Feature routes retain only active subdirectories (`actions/`, `components/`), eliminating empty scaffolding folders that cause confusion.
  2. Legacy Component Pruning: Removing superseded components after major page redesigns prevents dead code accumulation.
- **The mistake**: Leaving empty boilerplate folders from initial project generation.
- **Open question**: Should we add an automated ESLint rule to flag unreferenced component files in the repository?

## 2026-11-26 - Disabling Automatic Build-Time Folder Regeneration
- **What changed**: Removed `withFlowbiteReact` plugin wrapper from `next.config.ts`, removed `@source` and `@import` directives from `globals.css`, and deleted `.flowbite-react`.
- **Concepts learned**:
  1. Build Plugin Side Effects: Next.js configuration wrappers (like `withFlowbiteReact`) hook into Webpack/Turbopack initialization and can automatically write files or folders into the workspace before the server listens.
  2. Complete Plugin De-registration: Deleting an auto-generated folder or package is insufficient if the build tool wrapper is still wired into the framework configuration.
- **The mistake**: Deleting `.flowbite-react` while `withFlowbiteReact(nextConfig)` was still wrapping `next.config.ts`, causing Next.js to regenerate it on each start.
- **Open question**: Are there any other framework plugins in `next.config.ts` with custom compiler hooks?

## 2026-11-26 - Removing Therapist Field from Billing & Receipts
- **What changed**: Removed the Therapist input field from `new-bill-dialog.tsx`, adjusted customer details to a balanced 2-column layout, and stripped the therapist line from both 80mm thermal receipts and A4 tax invoices.
- **Concepts learned**:
  1. Billing Form Simplification: Restricting customer invoice headers strictly to billing essentials (customer name, phone, invoice metadata) removes unnecessary friction during cashier checkout.
- **The mistake**: Defaulting to printing staff names on consumer tax receipts where privacy or service detachment is preferred.
- **Open question**: Should therapist attribution be tracked purely in internal staff commission reports rather than customer-facing invoices?

## 2026-12-03 - Tally-Style GST Tax Invoice Layout with Spa Branding
- **What changed**: Rebuilt `printA4Invoice` in `src/lib/invoice-printer.ts` to match the Tally-style bordered GST Tax Invoice PDF, replacing the company logo with the Ira Spa lotus SVG, updating the company name to `IRA SPA PRIVATE LIMITED`, changing table headings to `Sl No. | Service / Treatment | SAC | Qty | Rate | Amount`, adding the CGST/SGST tax breakdown table, and filtering out the legacy 25-year manufacturing defects footer note.
- **Concepts learned**:
  1. Print CSS Grid Isolation: Using `display: table` / `border-collapse: collapse` in `@page` print templates ensures crisp 1px borders across browsers when printing to A4 PDF.
  2. Defensive Template Sanitization: Regex-filtering legacy template text at print render time prevents outdated database strings from appearing on customer bills.
- **The mistake**: Leaving the old invoice layout and unsanitized `footerNote` allowed legacy retail warranty text to print on spa bills.
- **Open question**: Should we also add a PDF download button alongside `window.print()` using `jspdf` so staff can save the Tally-style invoice directly without the print dialog?

## 2026-12-03 - Updating CA Export Report Branding & Table Headings
- **What changed**: Updated `src/app/(dashboard)/payments/components/ca-report-dialog.tsx` to draw the Ira Spa lotus vector icon in the PDF header, default the company name to `IRA SPA PRIVATE LIMITED`, and update table headings to `Sl No. | Invoice No. | ... | Service / Treatment`.
- **Concepts learned**:
  1. Vector Drawing in jsPDF: Basic geometric primitives (`roundedRect`, `ellipse`, `line`) render crisp resolution-independent icons in downloaded PDFs without external image CORS issues.
- **The mistake**: Leaving the CA report PDF header without the brand icon and with generic headings while the individual invoice printer had already been updated.
- **Open question**: Should we also add a "Print All Tally Bills" option inside `CaReportDialog` for bulk GST invoice printing?

## 2026-12-03 - Tally-Style GST Tax Invoice Export in jsPDF
- **What changed**: Rewrote `handleDownloadPdf` in `src/app/(dashboard)/payments/components/ca-report-dialog.tsx` to export A4 Portrait Tally-style GST Tax Invoices (one page per bill) matching the PDF template with Ira Spa lotus icon, company branding, `Sl No. | Service / Treatment | SAC | Qty | Rate | Amount` headings, Output CGST/SGST rows, and GST summary table.
- **Concepts learned**:
  1. Multi-Page PDF Generation in jsPDF: Iterating filtered invoices with `if (pageIdx > 0) doc.addPage()` produces a complete printable tax invoice packet in a single download.
  2. Precise Grid Drawing: Using explicit X/Y coordinates (`rect`, `line`, `splitTextToSize`) ensures vertical column dividers extend cleanly to the Total bar regardless of item count.
- **The mistake**: Initially updating only the HTML `printA4Invoice` helper while `CaReportDialog` used a separate `jsPDF` generator for the "Export Reports" button.
- **Open question**: Should we also include an optional summary cover page at page 1 before the individual Tally-style GST bills?

## 2026-12-03 - Embedding WebP Brand Logo & Default GSTIN on GST Bills
- **What changed**: Added `https://www.iraspa.in/_astro/logo.Dx6K46Uf_ZsIHmH.webp?dpl=dpl_Ejtpc48tcR5AYJYsEYRh21CA3uMr` to both `invoice-printer.ts` and `ca-report-dialog.tsx` (with `<canvas>` WebP-to-PNG conversion and vector lotus fallback), set default GSTIN to `29ACFFA5353F1ZF` across `payments-actions.ts`, `invoice-printer.ts`, and `ca-report-dialog.tsx`, and refined border weights for a sharper print layout.
- **Concepts learned**:
  1. WebP-to-PNG Canvas Transcoding: `jsPDF.addImage()` does not natively decode `.webp` across all environments, so drawing the image onto an offscreen `<canvas>` and exporting `image/png` ensures reliable PDF embedding.
- **The mistake**: Leaving `gstin` defaulting to empty string or `"N/A"` when Billing Settings lacked a saved GSTIN.
- **Open question**: Should we download the logo file into `public/` locally so `jsPDF` never depends on external CDN CORS headers?

## 2026-12-03 - Separating Non-GST Customer Bill (Print A4) from GST Report Export
- **What changed**: Updated `printA4Invoice` in `src/lib/invoice-printer.ts` to print a clean non-GST `BILL` (with Ira Spa logo, `# | SERVICE / TREATMENT | QTY | RATE | AMOUNT`, Subtotal, Discount, Total, and no GSTIN/SAC/CGST/SGST), while keeping Tally-style GST Tax Invoices exclusively in `CaReportDialog` Export Reports.
- **Concepts learned**:
  1. Document Purpose Separation: Keeping customer-facing `Print A4` bills free of GST tax breakdowns while keeping `Export Reports` compliant with GST Tally formatting satisfies both customer simplicity and accounting audit needs.
- **The mistake**: Putting the Tally GST Tax Invoice inside `printA4Invoice` instead of keeping `printA4Invoice` as a clean non-GST bill.
- **Open question**: Should we also hide the GST toggle by default on Step 0 of `NewBillDialog` when creating a regular customer bill?

## 2026-12-03 - Suppressing Browser Print Headers/Footers & Gating Print Bill on Paid Status
- **What changed**: Updated `@page { margin: 0 }` with `body { padding: 16mm 18mm }` in `src/lib/invoice-printer.ts` to hide browser date/page-number print headers/footers; commented out 80mm thermal buttons, renamed `Print A4` to `Print Bill`, and gated `Print Bill` on `invoice.paymentStatus === "paid"` in `invoice-detail-dialog.tsx` and `new-bill-dialog.tsx`.
- **Concepts learned**:
  1. `@page` Margin Suppression: Browsers inject default timestamps and `1/1` page counters into `@page` margin boxes; setting `@page { margin: 0 }` and applying margins as `body` padding removes those artifacts cleanly.
  2. Status-Gated Actions: Rendering `Print Bill` conditionally on `paymentStatus === "paid"` prevents staff from handing unpaid bills as paid receipts.
- **The mistake**: Using `@page { margin: 16mm 18mm }` left room for Chrome/Edge to print `12/3/26, 3:07 PM` and `1/1` on the bill.
- **Open question**: Should we also disable WhatsApp sharing or label it clearly when an invoice is unpaid?

## 2026-12-03 - Opening Payment Dialog Directly for Unpaid Invoices
- **What changed**: Added `initialInvoice?: Invoice` prop to `new-bill-dialog.tsx` to hydrate existing unpaid invoice details and updated `handleRowClick` in `payments/page.tsx` to open `<NewBillDialog>` when clicking an unpaid invoice row.
- **Concepts learned**:
  1. Upsert-Ready Modal Hydration: Passing `initialInvoice` into `NewBillDialog` sets `invoice` state so `createInvoice({ existingId })` and `markPaid(invoice.id)` update the existing unpaid record instead of inserting duplicates.
- **The mistake**: Opening the read-only `InvoiceDetailDialog` for unpaid rows left no direct way to collect payment after hiding `Print Bill` on unpaid invoices.
- **Open question**: Should clicking an unpaid invoice start directly at Step 1 (QR/Cash/Card) or keep Step 0 so staff can adjust discounts before paying?

## 2026-12-03 - Print Bill GST Choice & Daily Chartered Accountant Export Report
- **What changed**: Added `printA4GstInvoice` in `invoice-printer.ts`, added a "With GST Bill" / "Without GST Bill" selector before printing in `new-bill-dialog.tsx` and `invoice-detail-dialog.tsx`, and updated `ca-report-dialog.tsx` to default to Today's Daily CA Audit PDF with CGST/SGST/SAC breakdown.
- **Concepts learned**:
  1. Explicit User Intent Prompting: Asking "With GST Bill" vs "Without GST Bill" inline avoids browser popup blockers and gives staff one-click control over tax vs non-tax receipts.
  2. CA-Ready Daily Audit Format: Chartered accountants need a tabular daily register (Invoice #, Date, SAC, Taxable Value, CGST, SGST, Total GST, Payment Mode, Total) rather than individual customer invoices.
- **The mistake**: Conflating the CA export report with individual Tally bills instead of providing a daily tabular tax register.
- **Open question**: Should we also add a CSV/Excel export button alongside the CA PDF report for direct GSTR-1 spreadsheet import?

## 2026-12-04 - Global In-App Error Alert Provider
- **What changed**: Created `src/components/shared/error-alert-provider.tsx`, wrapped `src/app/(dashboard)/layout.tsx` in `<ErrorAlertProvider>`, and replaced all 6 `alert(...)` calls in `customers/page.tsx`, `add-customer-dialog.tsx`, `bookings/page.tsx`, `services/page.tsx`, and `staff/page.tsx` with `showError(...)`.
- **Concepts learned**:
  1. React Context + Custom Hook: `createContext` and `useErrorAlert()` let any nested page or dialog trigger a shared top-level alert banner without prop drilling.
  2. Effect Cleanup: Returning `() => clearTimeout(timer)` from `useEffect` cancels stale auto-dismiss timers if a new error arrives early.
- **The mistake**: Using browser `window.alert()` for Supabase errors, which blocks the main thread and looks out of place in the app UI.
- **Open question**: Should we also replace `window.confirm()` on delete actions with a styled confirmation dialog?

## 2026-12-09 - Fetching Customers from `clients` with `Booking` Counts
- **What changed**: Updated `src/app/(dashboard)/customers/actions/customers-actions.ts` so `customersService` reads, creates, updates, and deletes from `clients`, while `getAll()` fetches `Booking` rows in parallel to compute `totalBookings`, `totalSpent`, and `lastVisit`.
- **Concepts learned**:
  1. Parallel Queries with `Promise.all`: Fetching `clients` and `Booking` at the same time avoids waiting on two sequential network round-trips.
  2. Normalized Lookup Maps: Stripping non-digits to the last 10 digits (`normalizePhone`) and lowercasing names lets us match `Booking` rows to `clients` rows even when phone formatting differs (`+91` vs local).
  3. Deduplication by Key: Using a `Set` on repeated `clients` intake rows keeps one row per customer instead of showing duplicates.
- **The mistake**: Querying the `Customers` table with hardcoded `0`s for `totalBookings`, which missed intake customers saved in `clients` and ignored real `Booking` counts.
- **Open question**: Should we create a Postgres view or RPC function to aggregate `Booking` counts on the database side once the table grows large?
