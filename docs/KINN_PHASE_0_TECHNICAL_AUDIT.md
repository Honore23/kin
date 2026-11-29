# KINN Phase 0 Technical Audit — Onboarding and Discovery

**Repository:** Honore23/kin  
**Audited ref:** main  
**Scope:** Web onboarding, API onboarding/profile routes, profile/matching schema, match-queue and people discovery.  
**Purpose:** Establish safe implementation boundaries before changing production-facing behaviour.

## Confirmed current behaviour

### Web onboarding
- Routes are registered in `artifacts/kin-web/src/App.tsx`: `/onboarding/personal`, `/onboarding/occupation`, `/onboarding/ur`, `/onboarding/invite`, and `/onboarding/waiting`.
- `OnboardingPersonal.tsx` currently requires full name, Rwanda-format phone number, date of birth and a binary gender selection before advancing. It stores a local draft in `localStorage`.
- `OnboardingOccupation.tsx` currently requires an occupation, one of three relationship-intent values (marriage, long-term, casual), and at least one profile photo. It calls `POST /api/me/onboarding`.
- Student accounts are sent to the separate UR registration verification page after that step. The invite path is separate.
- The existing onboarding uses a dark palette, but its steps are dense form-style screens rather than the progressive, one-question-at-a-time selection-card flow requested.

### API and completion gates
- `POST /api/me/onboarding` currently rejects missing occupation, locationType, primaryGoal, fullName, gender or dateOfBirth; it also requires a profile photo.
- The endpoint maps the three legacy primary-goal values to `Marriage`, `Serious`, or `Casual`, writes occupation into `profiles.faculty`, sets `onboardingComplete = true`, and sets `accountStatus = active`.
- Separately, `PATCH /api/me` requires selfie verification, a valid Rwanda phone number and at least one profile photo before accepting `onboardingComplete = true`.
- The match queue itself returns no candidates until the viewer's selfie status is verified and `onboardingComplete` is true.
- Therefore the new optional-question policy must not weaken age, selfie, account eligibility, phone or photo safeguards. Optional matching answers must not become completion gates.

### Existing profile and discovery fields
- `profiles` already has `primaryIntent`, `intentClass`, `faculty`, `campusName`, `tags`, `isIncognito`, `profilePaused`, `profileActive`, `hideFromPeople`, age/gender/distance preferences, and other profile extras.
- `tags` is constrained to at most five entries in the existing Supabase migration.
- The profile API currently exposes `isIncognito`, `profilePaused`, `hideFromPeople` and matching preferences in the current-user profile response.
- Existing relationship-intent data is legacy and coarse (Marriage/Serious/Casual). A migration/normalization strategy is needed before replacing it with the richer intention taxonomy.

### Incognito
- `profiles.isIncognito` already exists and defaults to false.
- `GET /match-queue` already has partial Incognito handling: an Incognito candidate is included only if that candidate has an existing interest directed to the current viewer.
- This is close to the requested “only people I've liked can discover me” behaviour, but must be tested against pending/withdrawn likes, blocks, reports, existing matches, other discovery endpoints and API leakage.
- Do not add a second Incognito field. Audit and complete the existing implementation.

### Snooze / pause
- `POST /me/pause` already toggles `profiles.profilePaused`.
- The inspected `GET /match-queue` candidate query checks `profileActive` but does not visibly filter `profilePaused` for candidates. This means the current pause endpoint must not be assumed to provide reliable Snooze visibility semantics.
- Snooze needs explicit candidate-side exclusion across every discovery surface while preserving existing matches and chat access. A timed Snooze requires an expiry field or equivalent durable state; current boolean pause alone does not encode duration.

### Hide person
- No dedicated one-way hidden-profile relationship table or equivalent was found in the inspected profile/matching schema.
- Existing `hideFromPeople` is a global profile-level visibility flag, not “hide this specific person from my own deck.”
- Implement a separate actor-to-target relation. Do not overload global hide, block, report, pass, or contact blocking.

## Risks and implementation constraints

1. Do not reinterpret the legacy `primaryIntent` values in place without a migration/backfill and compatibility plan.
2. A skipped optional answer must remain null/unknown, never be translated to “Casual”, “Serious”, “No”, or any negative match signal.
3. Keep age eligibility, selfie verification, account status, phone and photo safeguards unchanged unless separately reviewed.
4. Student verification, invite claiming, waitlist and existing accounts must continue to work.
5. Lifestyle answers should be private by default and have explicit per-field display controls; avoid exposing them through public profile payloads by accident.
6. All discovery visibility restrictions must be enforced server-side in every discovery endpoint, not only in UI components.
7. Existing chat access must be governed by match/conversation authorization and safety/block rules, not by discovery visibility.
8. Check the live Supabase schema against repository migrations before shipping any migration. This audit did not query the production database.

## Recommended implementation sequence

### Phase 1 — Onboarding foundation
- Introduce a progressive question-step component and consistent progress/back/skip controls.
- Preserve current essential personal and safety requirements.
- Make relationship intention, education/occupation details, lifestyle and interests optional.
- Extend the API to accept absent optional answers and preserve them as null.
- Keep the old intent fields compatible until a reviewed data migration is ready.
- Add profile edit support and explicit visibility controls for optional lifestyle answers.
- Localize all new copy in English and Kinyarwanda.

### Phase 2 — Privacy
- Reuse and harden `isIncognito`.
- Extend Snooze with a durable optional expiry and filter it in all discovery endpoints.
- Add a dedicated hidden-profile relation and manage-hidden UI.
- Add regression tests for each endpoint and verify chat continuity.

### Phase 3 — Recommendation quality
- Separate hard dealbreakers from soft preferences.
- Treat absent answers as unknown.
- Begin with explainable ranking signals and test recommendation outcomes before displaying a compatibility score.

## Not yet verified
- Production/live database schema and RLS policies.
- Full set of discovery-like surfaces beyond the inspected match queue and People route.
- Existing app UI and API consumers outside the inspected web flow.
- Automated test/build results for proposed changes (no application code has been changed in this audit).
