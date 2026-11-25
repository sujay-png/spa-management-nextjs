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
