# KINN development board

**Updated:** 4 December 2026  
**Current milestone:** Profile v1 verification and stabilization

This is the active task board. The product requirements and implementation history live in [docs/KINN_IMPLEMENTATION_PLAN.md](docs/KINN_IMPLEMENTATION_PLAN.md). Only mark an item complete when there is implementation or test evidence; a visible button or successful build alone is not enough.

## P0 — Finish Profile v1

### Photos and media
- [ ] Test photo upload on a real account.
- [ ] Confirm the six-photo maximum is enforced by the server.
- [ ] Confirm a member cannot delete below the two-photo minimum.
- [ ] Test primary-photo selection and custom ordering.
- [ ] Confirm order and primary photo survive refresh and sign-out/sign-in.
- [ ] Confirm storage objects are removed when a photo is deleted.
- [ ] Verify photo privacy in the actual candidate/public profile view, not only the owner's preview.

### Profile data and settings
- [ ] Test profile edits, save errors and reload persistence.
- [ ] Confirm completion progress is derived from saved profile data and optional fields remain optional.
- [ ] Test read receipts with two accounts.
- [ ] Test Hide from People, Incognito and Snooze/pause across all relevant discovery surfaces.
- [ ] Confirm existing matches and chats remain available when discovery visibility changes.
- [ ] Test Free Tonight and other discovery preferences after reload.
- [ ] Confirm the public preview matches what another eligible member sees.

### Verification, membership and account
- [ ] Test verification submission, pending, rejection/resubmission and approval.
- [ ] Confirm Marriage Room membership status and expiry reflect server data.
- [ ] Keep payment history/cancellation unavailable until supported by payment APIs.
- [ ] Confirm pause/resume and sign-out work reliably.
- [ ] Do not add account deletion/export/session controls until secure server-side workflows exist.

### Experience and release checks
- [ ] Audit Profile screens in English and Kinyarwanda.
- [ ] Replace hard-coded user-facing text with shared translation keys.
- [ ] Test loading, empty, success and error states.
- [ ] Test navigation/back behaviour and small Android/mobile viewports.
- [ ] Run workspace library, API and web build checks.
- [ ] Run the Android APK workflow for the release candidate.
- [ ] Complete live smoke tests; record any deployment or database issues before calling Profile v1 accepted.

## P1 — Discover

- [ ] Verify candidate eligibility and mutual preference filters.
- [ ] Verify Incognito, Snooze, Hide Person, block and report enforcement on every discovery endpoint.
- [ ] Verify profile card photos, detail view, Like/Pass/Request actions and filters.
- [ ] Confirm existing matches and conversations are unaffected by discovery-only controls.

## P2 — Social, Likes and Chats

- [ ] Verify Social posts, stories, comments, reactions and follows.
- [ ] Keep social follows separate from dating likes and matches.
- [ ] Verify incoming/outgoing likes, compliments, proposals and request states.
- [ ] Verify Messages and Matches lists, unread states, real-time delivery, voice notes and read receipts.
- [ ] Verify report/block and conversation safety rules.

## P3 — Release readiness and regional expansion

- [ ] Verify production schema and migrations before release.
- [ ] Verify web deployment and API health.
- [ ] Verify Android build artifact for the release commit.
- [ ] Plan country-aware onboarding, phone verification, location, currencies, payment support and localization before claiming EAC-wide availability.

## Explicitly deferred until backend support exists

- Video upload/playback/deletion until private storage, validation, moderation and authenticated APIs are ready.
- Payment history and cancellation until payment APIs support them.
- Account export, session/device management, deactivation and deletion until secure server-side workflows exist.
- Advanced compatibility scoring until data quality and recommendation outcomes have been validated.
