# KINN product implementation plan


> **Current execution priority — updated 4 December 2026:** Finish and verify the agreed Profile v1 scope before moving to new feature work. This temporary priority supersedes the older execution ordering below; the detailed requirements remain applicable. After Profile acceptance, resume the core navigation roadmap with Discover, then Social, Likes and Chats. Use the root [README](../README.md) and [development board](../TODO.md) for the current status snapshot.


Working branch: `main` (the product owner's explicit instruction is to push completed batches directly to main).
Primary navigation, in exact order: **Discover → Social → Likes → Chats → Profile**.
Test target: deployed web/PWA first; retain Android APK build support.

## Execution order

### A. Finish previously agreed core experience (before new international expansion)
1. **Discover (Tinder/Bumble-inspired):** full-bleed profile cards, photo pagination, concise identity/lifestyle facts, clear Like/Pass/Request actions, filters and profile detail view; retain existing verification and matchmaking eligibility rules.
2. **Discovery privacy and control:** persistent timed Snooze (remove a profile from discovery for the chosen duration, without deleting existing matches or chats); Hide person (one-way exclusion from future discovery); Incognito (only eligible people the member likes can see them); pause discovery. Keep these meanings distinct and explain them in UI. Enforce every control server-side.
3. **Social:** Instagram-like feed, stories, media creation, reactions/comments, follow graph and reporting; keep social follows separate from dating likes/matches.
4. **Likes / activity:** incoming likes, outgoing likes, compliments, searches/activity, match requests and request status. A member who liked another member can initiate a match request where policy/eligibility permits. Show pending/sent/accepted/declined states; avoid duplicate requests and respect limits.
5. **Chats:** two sections, Messages and Matches. Messages prioritizes active/recent conversations and unread state; Matches lists all active connections, including those with no messages. Preserve real-time messaging, voice notes, reactions, typing, delivery/read state, games, report/block and existing conversation lifecycle.
6. **Profile control centre:** complete profile management described below; separate public profile preview from private account settings.
7. **Marriage / premium:** preserve Marriage Room, paid access, payment initiation/USSD and related profile entry points; make entitlements, expiry, receipts and country support clear.
8. **Regression and release:** typecheck, lint/build, migration review, deployed web smoke tests, auth/onboarding, media CRUD, privacy enforcement, likes/requests, chat realtime, mobile/responsive/PWA and APK workflow.

### B. Profile control centre (detailed requirements)
Profile is the home for everything a member can edit, complete, remove, pause, or configure.

**Profile overview**
- Header: avatar/primary photo, display name, age, location, verification badges and profile-completion progress.
- Actions: Edit profile, Preview public profile, Verification, Settings.
- Completion checklist with optional sections clearly distinguished from required eligibility steps.
- Profile sections: Personal details; photos; videos; stories/posts; bio/prompts; voice intro; interests/tags; lifestyle habits; relationship intentions; dating preferences; education/career; languages; location/travel passport; social presence; Marriage Room.
- Let users fill incomplete optional fields later without forcing them through onboarding again.

**Media library**
- Dedicated Photos, Videos and Stories/Posts management.
- Upload, preview, reorder, set primary photo, replace, delete, and understand audience/visibility.
- Confirm destructive deletion; remove storage objects as well as database rows; never expose another member's private media.
- Respect file type/size/duration limits and show upload progress/errors.
- Video management must be implemented only after verified video storage/schema/API exists; do not fake video controls on photo-only endpoints.

**Settings (centralized, not scattered across profile editing)**
- Discovery: Incognito, timed Snooze, pause/hide profile, distance/age/gender/intent filters, Passport.
- Privacy & safety: hide individual people, blocked contacts, block/report, profile visibility, contact discovery, read receipts, online/last-active visibility, media audience.
- Notifications: push, email/SMS where supported, likes, matches, messages, social activity and marketing preferences.
- Messaging: read receipts and other supported chat controls.
- Language and region: language, country, currency display, time zone and measurement units.
- Account/security: verified phone/email, sessions/devices, sign out, account export, deactivate, delete account.
- Memberships/payments: plan, Marriage Room access, payment history and cancellation.
- Accessibility: text scaling, motion and assistive preferences where supported.
- Show unavailable controls as planned/disabled only when clearly labelled; do not imply backend enforcement exists until implemented.

### C. International EAC readiness (after A and B)
- Country-aware signup and E.164 phone numbers.
- Initial markets: Rwanda, Kenya, Uganda, Tanzania, Burundi; architecture extensible to DRC, South Sudan and Somalia.
- Localized English, Kinyarwanda, Kiswahili and French.
- Country/city-aware discovery and cross-border controls with explicit consent.
- Currency formatting for RWF, KES, UGX, TZS and BIF; payment providers and USSD only where actually integrated.
- Local time zones, dates, distances, units and country-specific safety/reporting operations.
- Keep dating matches and social follows as separate relationship graphs.

## Product safety and data integrity rules
- Existing matches and chats survive Snooze, Incognito and discovery pause; these controls affect discovery visibility, not existing conversations.
- Hide-person is reversible and distinct from block. Block/report must also enforce communication and safety restrictions.
- Incognito semantics must be consistent across discovery, likes, requests, search, social and server endpoints; do not rely on client-side hiding.
- Request eligibility, anti-spam limits, duplicate protection and reciprocal match creation remain server-authoritative.
- Every schema change is a reviewed, versioned Supabase migration. Render pre-deploy migration execution must succeed before release; never use an unreviewed schema push against production.
- Do not claim a feature is complete until API, persistence, authorization, UI and tests are all present.

## Implementation log — 2026-11-29

- Added the profile overview/media/settings sections to the web app.
- Added authenticated profile photo loading, JPEG upload and deletion using existing media endpoints.
- Split the Chats view into Messages and Matches, filtering message-less matches out of Messages.
- Added discovery snooze controls (24 hours, 3 days, 7 days, resume) and a hidden-people manager to Settings.
- Added a Hide action to People discovery cards; existing matches and chats are intentionally retained.
- Enforced candidate snooze expiry and Incognito visibility in the People discovery API.
- Kept timed snooze separate from the account-wide pause flag so expiry restores discovery automatically.
- GitHub main-to-deployment-repository synchronization workflow completed successfully for commit `1b634353fc2bcfe10be31b60d1721706d4a70b54`.
- **Not yet verified:** production database migration execution, Render deployment health, full TypeScript/build checks, and end-to-end privacy tests.

- Profile wiring cleanup: separated the profile overview from Edit profile, Photos & media, Discovery preferences, Privacy & safety, App preferences, and Account sections.
- Moved lifestyle/vibe, bio, interests and voice intro controls into Edit profile; moved Free Tonight and Passport into Discovery preferences; moved incognito, contact blocking, hidden people, snooze, read receipts and hide-from-discovery into Privacy & safety; moved language and PWA install into App preferences; moved sign-out into Account.
- Removed hard-coded trust score and institution badge from the profile identity card; display name now uses the authenticated profile data when available.
- **Still pending:** wire full profile completion and public-profile preview; implement server-backed video management only after video APIs/schema are verified; complete account security/deactivation/deletion only with supported backend workflows; relocate name search into Discover and trending content into Social; verify typecheck/build and deployment health.

- Added direct Photos access from the Profile overview and reset Profile to its overview whenever the Profile primary destination is selected.

## Implementation pass — 2026-11-29 (continued)

### Completed in this pass
- Repaired the Profile section JSX structure and added a data-derived profile-strength checklist. The checklist uses fields already returned by the authenticated profile endpoint and does not make optional answers onboarding requirements.
- Added a public-profile preview using the signed-in member's currently available profile data and managed photo previews.
- Added a Social sub-navigation for Community and Trending, bringing Trending under Social instead of requiring a separate primary destination.
- Preserved the five primary destinations: Discover, Social, Likes, Chats, Profile.
- Added a GitHub Actions validation workflow that installs the pinned workspace dependencies, builds workspace library declarations, and runs the KINN web production build.
- Confirmed the source-to-deployment-repository sync workflow completed successfully for commit `a4c111c46481d91e3d1e66ee2dad204d0be66fa0`. Newer commits are being synchronized separately.

### Verification notes
- The first validation attempt found JSX structure errors in AppScreen; those were corrected before this entry.
- The next type-check attempt parsed AppScreen without reporting errors but exposed existing React type-version conflicts in `src/components/ui/calendar.tsx` and `src/components/ui/spinner.tsx`, plus unbuilt workspace declaration output for `@workspace/api-client-react`.
- The validation workflow was adjusted to build workspace declarations first and then run the production Vite build. This verifies compilation/bundling but is not a substitute for a clean full TypeScript type-check.
- Production database migrations, Render health, media privacy, full end-to-end flows and Android APK build remain unverified.

### Remaining product work before declaring the agreed batch complete
1. Profile: verify every edit field persists and reloads; add safe photo ordering/primary-photo support only if the API supports it; add video management only after video storage, moderation, upload and deletion endpoints exist; finish notifications, membership/payment history, account export/deactivation/deletion only with server-backed implementations.
2. Discover: complete filter controls and ensure recommendations use mutual preferences, country-aware location and explicit cross-border consent; move people/name search into Discover if the existing search endpoint supports it.
3. Likes: verify incoming likes, sent likes, compliments and match requests are separate, correctly counted and server-authoritative; keep paywall behaviour from obscuring basic connection intent without a clear product decision.
4. Chats: verify Messages and Matches tabs, unread states, real-time delivery, reactions, voice notes, read-receipt preferences, report/block and match-request handoff.
5. Social: keep stories, posts, comments/reactions and Trending within Social; preserve the distinction between social follows and dating matches.
6. International EAC readiness: do not advertise international support until country-aware phone verification, country/city discovery, language coverage (English, Kinyarwanda, Kiswahili, French), currency/payment handling, time zones and country-specific safety operations are implemented and tested.
7. Release: require successful web build, source-to-deployment sync, production migration verification and user-reported Render smoke test before calling the batch production-ready.

- Added Verification and Membership destinations inside Profile settings. Verification accurately distinguishes verified, pending, rejected and not-submitted states; a pending selfie is not prompted for duplicate submission. Membership shows the recorded Marriage Room expiry and links to the existing Marriage Room flow; payment history/cancellation remain unavailable until supported by payment APIs.
- Updated the native app's post-auth route so a member whose selfie is `pending` can proceed through the remaining onboarding and into the app. Members who have not submitted or were rejected are directed back to Profile to submit/resubmit. Server-side discovery candidate queues continue to require verified selfie status.
- Moved the main-menu Trending action into Social → Trending and removed the separate hidden Trending tab state/render path.
- Confirmed deployment sync completed for commit `5f02f943f521b7d233e4aa68b2ea68d4ca9179d5`; the deployment repository's `main` ref matches that SHA.
- Confirmed the KINN web production build workflow succeeded for commit `1c8492d93b9c4a34d9e218df4547807d0dacc487`; the latest navigation-only commit has a new validation run in progress.
- Android APK workflow is running from commit `1c8492d93b9c4a34d9e218df4547807d0dacc487`; no APK artifact is claimed until the workflow finishes and uploads it.

### Privacy correctness audit — Incognito
- Corrected the incognito predicate in both People discovery and the matchmaking queue: an incognito profile is now discoverable only by a viewer who has already liked that profile (the viewer is the interest sender). This reverses an earlier predicate that incorrectly checked whether the incognito member had liked the viewer.
- Applied the same server-side rule to the Social post feed, legacy feed endpoint and Stories list. Members still see their own posts/stories while incognito.
- Kept timed Snooze and hide-person distinct from Incognito; Snooze affects new discovery, hide is a reversible one-way exclusion, and Incognito controls visibility to non-liked members.
- **Still requires runtime verification:** test with two accounts in each direction (A incognito → B not liked; B likes A; A likes B; hidden; snoozed; matched) and confirm no alternate API endpoint leaks a profile or story.


### Profile media — video preparation UI
- Added a Photos / Videos switch inside Profile → Photos & videos.
- Kept the existing photo upload, preview and delete flow unchanged.
- Added a clear Videos preparation notice and a disabled upload action. This is intentionally a status/placeholder panel, not a fake uploader: video upload, playback and deletion remain disabled until secure storage, schema, moderation and authenticated APIs are implemented.
- Added transparent wording that Google Drive is only being evaluated as a possible storage option; it is not connected and KINN does not currently store videos there.
- Next: assess storage providers and Google Drive API constraints, then implement a provider abstraction with private object access, signed playback URLs, file validation, moderation, deletion and retention policies before enabling video uploads.


## Development update — 2026-12-04

- Added the repository root README as the project overview, architecture guide, development entry point and current status snapshot.
- Replaced the stale root TODO list with a development board aligned to the current Profile v1 milestone and the subsequent Discover, Social, Likes and Chats work.
- Profile photo reordering and primary-photo changes now update transactionally; photo deletion and remaining-photo ordering are also transactionally updated while preserving the two-photo minimum.
- Profile privacy preference handlers now wait for successful API responses before changing local state and surface save errors instead of silently ignoring them.
- The Profile preview UI now visually treats secondary photos as locked until a mutual match. This still requires comparison with the actual candidate-facing profile and media authorization.
- Added a Profile Account pause/resume control using the existing authenticated `POST /me/pause` endpoint.
- Confirmed the web/API validation workflow succeeded for commit `c27293564be4cb9241cf5312ad2f18c630463730`, and the source-to-deployment sync workflow completed with matching `main` refs.
- **Not yet verified:** live-account photo lifecycle and storage cleanup; candidate-facing photo privacy; two-account privacy and chat-continuity tests; verification lifecycle; full Profile localization; production deployment health and database state. The successful build is not an end-to-end test.
