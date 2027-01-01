# GrowHub v4.1 Cloud Integration - Progress v3

## This update

### Custom student behavior submissions
- The custom self-entry deed form now calls `submit_custom_behavior()` instead of writing a local-only request.
- Student-selected stars are stored as `requested_stars`; they are not added to the student's balance on submission.
- The RPC derives the organization from the authenticated student's active membership.
- The RPC validates the target teacher or subject belongs to the same organization.
- Pending custom submissions are reloaded from `behavior_records` and displayed in student history / teacher inbox.

### Teacher review
- Custom behavior review calls `review_custom_behavior()`.
- The wrapper reuses `review_behavior()` for the existing permission checks, pending-state check, and exactly-once star award.
- Teacher reply text is stored in `behavior_records.admin_note`.
- Rejected requests do not award stars.

### Request display mapping
- Gift and challenge requests now include student name/code and display title/emoji/target.
- Challenge requests assigned by subject are routed to the subject teacher inbox.

## Required Supabase migration

Before testing custom behavior submission/review, run this file in Supabase SQL Editor:

`supabase/growhub_v4_1_custom_behavior.sql`

It adds:
- `behavior_records.requested_stars`
- `behavior_records.admin_note`
- `submit_custom_behavior(text, integer, text, uuid, text)`
- `review_custom_behavior(uuid, text, integer, text)`

The migration calls the existing `review_behavior()` function; it does not replace it.

## Checks performed
- `app.js`: Node syntax check passed.
- `supabase-cloud-adapter.js`: Node syntax check passed.
- ZIP integrity check passed after packaging.

## Not yet complete
- Admin CRUD for books, students, teachers, subjects, behavior options, gifts, and challenges.
- Supabase Auth account provisioning / password reset flows for newly created students and teachers.
- Full end-to-end testing with real student, teacher, and super_admin accounts.
- Full RLS verification for every table and role.

Do not treat this progress package as production-ready until the migration has been applied and the three roles have completed end-to-end tests.
