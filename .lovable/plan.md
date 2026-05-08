# Plan

The backend connection errors in your console were transient (the hosted backend is healthy from our side). Real work below.

## 1. Database
- Add `batch` column to `interviews` table: text, nullable, with allowed values `full_stack`, `mca`, `data_science`, `startup_classic`.

## 2. Unify email theme (navy + gold)
Rewrite all 5 templates in `supabase/functions/send-email/index.ts` to share one base layout:
- Header: `#1a237e` navy, gold trophy emoji, white "Certificate of Excellence" / contextual title, "Fortune Cloud Technologies" subtitle.
- Body: white, dark text, blue-left-bordered details box, cream `#fffde7` summary box with gold left border.
- Footer: "We appreciate your time and will update you soon regarding the next steps."
- Booking, walk-in, absent, slot-rearranged, and result emails all use the same shell — only accent color and content vary (red for absent, blue for rearranged, gold for result).

## 3. Replace certificate with grade badge
- Remove the "Download Certificate" button and stop attaching the PDF.
- Generate the badge as **inline HTML/CSS** inside the email (most reliable across mail clients — no image hosting needed).
- Badge content (3 lines + grade stamp):
  - Fortune Cloud Technologies
  - {Student Name}
  - {Batch Name}
  - Grade stamp: A1+++ (23–25), A++ (20–22), A+ (17–19), A (14–16), Participation (<14)
- Per-batch gradient + subtle SVG pattern background:
  - Full Stack → green `#1b5e20 → #43a047`
  - MCA → blue `#0d47a1 → #1976d2`
  - Data Science → amber `#f57f17 → #fbc02d`
  - Startup Classic → purple/gold `#4a148c → #7b1fa2`
- The `generate-certificate` edge function will be repurposed to compose this badge HTML and send via the unified email function. The `certificates` storage bucket and PDF generation are no longer used (left in place, inert).

## 4. Batch selector in Create Interview
- Below the title input, add 4 toggle buttons: Full Stack | MCA | Data Science | Startup Classic.
- Single-select, highlighted when active, validation error if none selected on submit.
- Persist to `interviews.batch`. Used to theme the badge in outgoing result emails.

## 5. Rename "Certificate" → "Result"
- Buttons: "Send All Certificates Now" → **Send All Results Now**, "Schedule All Certificates 7 PM" → **Schedule All Results 7 PM**, individual "Send Certificate" → **Send Result**.
- Live monitoring column "Certified" → **Result Sent**.
- Excel export column "Certified" → **Result Sent**, plus add **Batch** and **Grade** columns.
- Modal/toast copy updated accordingly.

## 6. Verify
- Run a build check, confirm no type errors, and visually confirm the admin dashboard layout is unchanged except for the rename + new batch buttons.

Confirm and I'll implement.