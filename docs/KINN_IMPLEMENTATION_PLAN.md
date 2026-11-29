# KINN product implementation plan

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
