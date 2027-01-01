# GrowHub v4.1 cloud integration progress

## Completed in this pass
- Connected the existing padlock login handler to `GrowHubCloud.init()` and `GrowHubCloud.signIn()`.
- Student login now uses student code + exactly 6 numeric digits.
- Teacher/admin login uses the selected profile email and Supabase Auth.
- Adapter role validation maps the UI's `admin` label to database role `super_admin`.
- After successful login, the app loads organization data from Supabase rather than continuing to use the demo state.
- Preset behavior-option clicks now call `submit_behavior_option`; the UI no longer awards stars immediately and displays a pending-review state.

## Not yet completed
- Custom behavior submissions still need a secure database RPC and UI integration.
- Redemption, challenge submissions/reviews, and all administration CRUD handlers still contain local-state paths.
- Teacher/admin identity selection needs a real-account test against the current organization data, especially the super-admin profile.
- Role-specific SELECT/RLS compatibility for every table must be verified with student, teacher, and super-admin accounts.
- Session restoration and logout need to be wired into the existing app shell.

Do not treat this package as a fully cloud-integrated production release yet.

## Additional integration work (current pass)
- Gift redemption confirmation now calls `request_redemption(uuid, integer, text)` instead of locally deducting stars or creating a fake request. The app reloads organization state after the RPC succeeds.
- Challenge submission now uploads an evidence image to the `growhub-media` bucket (when provided), calls `submit_challenge_submission`, and reloads cloud state.
- Gift review now calls `review_redemption_with_note`; rejection/refund and stock restoration are left to the database transaction.
- Challenge review now calls `review_challenge_submission`; the database awards points and records the review.
- Admin request handler no longer manually mutates student balances for these cloud-backed request types.

## Remaining critical gap
- Custom self-entry deeds still create a local-only request. The current supplied SQL does not define a dedicated secure RPC to create these custom behavior records. This path must not be considered cloud-ready yet; it needs a new database RPC with student-membership validation and teacher/super-admin review authorization, followed by UI integration.
- Preset behavior review is wired to `review_behavior`, but this must be verified against the actual `behavior_records` insert path and current RLS policies using real accounts.
- Admin CRUD (books, students, teachers, subjects, behavior options, rewards, challenges) remains incomplete.
- The current reward review RPC authorizes super-admin only; teacher review of redemptions is not supported by that SQL definition.
- Full end-to-end testing against the live Supabase project has not been performed in this environment.
