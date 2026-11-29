# KINN onboarding, compatibility and privacy product plan

**Status:** Product specification approved for implementation planning  
**Branch:** `feature/onboarding-compatibility-privacy`  
**Decisions:** Balanced onboarding; compatibility questions are optional and skippable.

## Product objective

Help adults in East Africa discover people whose intentions, preferences and lifestyles are compatible, while giving each member understandable control over who can discover them. Keep the experience simple, attractive, mobile-first and fast. Use Tinder/Bumble-style progressive onboarding as interaction inspiration, but retain KINN's own visual identity, language and product rules.

## 1. Onboarding principles

1. Ask one focused question or small group of related questions per screen.
2. Show progress, a clear Back action, and a visible Skip action on optional steps.
3. Explain briefly why a question helps recommendations.
4. Save progress as the user goes; returning to onboarding must restore answers.
5. Never treat a skipped answer as a negative answer.
6. Let members edit answers later in Profile.
7. Do not block entry to the app for optional compatibility questions.
8. Keep legally/product-essential account requirements separate from optional matching enrichment. Existing age and account eligibility checks remain enforced.
9. Use inclusive, plain language and Kinyarwanda/English localization; avoid assumptions that every member is a student, employed, drinks, smokes, owns pets or seeks marriage.

## 2. Balanced onboarding journey

### A. Essential account and safety setup

Retain the existing account creation and age/eligibility checks. Confirm which existing fields are required by current API/database constraints before changing them. Do not weaken age verification or other existing eligibility checks.

### B. Dating intention (optional, high-value)

Prompt: **“What are you looking for?”**

Options (multi-select only if product rules explicitly support multiple intentions; otherwise single-select):
- Long-term partner
- Long-term, open to short-term
- Short-term, open to long-term
- Short-term dating
- New friends
- Still figuring it out

Add helper copy: “Your answer can change. You control what appears on your profile.” Provide Skip.

### C. Education and work (optional)

Ask for school/institution and occupation separately. Support free-text institution/occupation with suggestions only where verified data exists. Do not require University of Rwanda membership; student verification remains a separate, voluntary verification path. Provide Skip.

### D. Lifestyle (optional)

Use compact, tappable chips and allow “Prefer not to say” / Skip. Candidate questions:
- Drinking frequency
- Smoking
- Exercise frequency
- Pets / comfort around pets

Do not infer health status or make moral judgments. Do not expose sensitive answers by default. Members must be able to choose which answers are visible on their profile.

### E. Interests and everyday life (optional)

Choose a small number of interests and activities from a manageable, localized list; allow custom additions only after moderation and normalization rules are designed. Include a “Not now” path.

### F. Profile completion and entry

Show a concise preview of what is public, what is private, and which questions were skipped. Enter Discover without forcing optional answers. Offer profile completion later without nagging.

## 3. Recommendation model

Build recommendations in stages; do not launch an opaque compatibility percentage before there is enough data and validation.

### Hard eligibility and dealbreakers

Apply safety and eligibility rules first, then only the explicit filters a member marks as dealbreakers:
- age eligibility/range;
- discovery distance/region;
- gender and who they want to discover, based on their declared preferences;
- relationship intention only when the member explicitly sets it as a dealbreaker;
- blocks, hidden profiles, snoozed accounts and visibility restrictions.

A missing optional answer is **unknown**, not a mismatch.

### Ranking signals

Use explainable, weighted signals after hard exclusions:
- aligned relationship intentions;
- shared interests;
- lifestyle preferences where both people answered;
- education/work or shared communities only when relevant and voluntarily supplied;
- recency and variety so the deck does not become repetitive;
- quality and safety signals that do not punish protected or sensitive characteristics.

Start with transparent rules and measure outcomes. Do not use inferred religion, ethnicity, health, sexuality or other sensitive traits to rank people. Do not claim a precise compatibility score until it has been tested against meaningful user outcomes.

### Member controls

Filters must distinguish:
- **Dealbreaker:** exclude candidates who do not meet it.
- **Preference:** use as a ranking boost, not an exclusion.
- **Profile detail:** information shown to others, not automatically a ranking rule.

## 4. Privacy and discovery controls

These controls are separate and must be enforced by server-side discovery and interaction authorization, not only by hiding cards in the client.

### Snooze discovery

Purpose: temporarily stop appearing to people who have not already connected.

Expected behaviour:
- exclude the member from new discovery and new recommendation pools;
- preserve their account, profile data, matches and existing chats;
- preserve existing conversations and allow messaging with existing connections, subject to block/safety rules;
- allow reactivation at any time;
- offer durations such as 24 hours, 72 hours, one week or until manually resumed;
- make current state and end time clear.

Snooze is not account deletion, logout, unmatching or blocking.

### Incognito discovery

Purpose: the member can browse and initiate interest, but is not broadly discoverable.

Expected behaviour:
- exclude the member from general discovery for everyone;
- allow visibility only to eligible members whom the incognito member has actively liked/sent interest to;
- if the recipient is eligible to see and respond, normal mutual-interest/match/chat rules apply;
- preserve existing matches and conversations;
- turning Incognito off restores normal discovery subject to Snooze, blocks and other eligibility rules.

Do not reveal that a member is using Incognito to people who cannot see them. Define what happens to likes already sent and pending requests before implementation.

### Hide person (one-way personal exclusion)

Purpose: stop seeing a specific account in one's own discovery experience without necessarily blocking or notifying that person.

Expected behaviour:
- hide the selected account from the acting member's discovery, recommendations and relevant suggestion surfaces;
- do not notify the hidden person;
- do not automatically prevent the hidden person from seeing the acting member;
- do not automatically terminate an existing chat or match;
- provide a manage-hidden-people screen and an undo action;
- keep Block and Report separate and more restrictive.

### Blocking and safety precedence

Block, report, moderation restrictions, age eligibility and account suspension take precedence over Snooze, Incognito and Hide. A hidden account is not a substitute for blocking when a member needs safety or contact prevention.

## 5. Suggested data model (subject to existing schema audit)

Do not create migrations until existing Drizzle schema, API routes and production database are compared.

Potential profile fields or related tables:
- `relationship_intentions`: normalized optional values;
- `education` / `institution`: optional text or verified institution reference;
- `occupation`: optional text or normalized category;
- `lifestyle_answers`: structured optional answers with per-field visibility;
- `interest_ids`: normalized interests;
- `discovery_snoozed_until`: nullable timestamp; null means not snoozed;
- `incognito_enabled`: boolean default false;
- `hidden_profiles`: actor user ID, target user ID, created timestamp; unique actor/target pair.

Prefer normalized tables for multi-select values and privacy visibility if that matches the existing schema conventions. Avoid storing all privacy state in an unvalidated JSON blob. Add indexes for discovery filtering and hidden-profile exclusion.

## 6. Server-side discovery rules

A candidate may be returned only when all applicable conditions pass:
1. Both accounts are eligible and active.
2. Candidate is not blocked in either direction and is not restricted by moderation.
3. Candidate is not snoozed at query time.
4. Candidate has not hidden the requesting member, where product policy requires reciprocal safety exclusion.
5. Requesting member has not hidden the candidate.
6. Candidate's Incognito policy permits this requesting member to discover them (requesting member has an active prior like/interest from candidate).
7. Candidate meets hard eligibility filters and dealbreakers.

The exact reciprocal handling for Hide Person must be decided and documented before backend implementation; do not silently turn a one-way hide into a block.

Apply the same visibility rules to recommendation endpoints, search, likes previews, social surfaces and any alternate route that could leak profiles. Existing chats are governed by conversation membership and block/safety policy, not discovery visibility.

## 7. UX and visual direction

- Dark, high-contrast interface consistent with KINN's existing design tokens.
- Large, readable question headings; short explanatory text.
- Tappable cards/chips with clear selected states and generous spacing.
- One primary action at the bottom; Back and Skip are secondary.
- Smooth transitions, no unnecessary decorative steps.
- Mobile-first and responsive on the web app.
- Kinyarwanda and English from the start; no hardcoded user-facing strings in components.
- Accessibility: keyboard operation, visible focus, screen-reader labels, sufficient contrast and reduced-motion support.

## 8. Delivery plan

### Phase 0 — Audit and product decisions
- Map existing onboarding pages, API payloads, Drizzle models and live schema.
- Identify current required fields, profile completion gates and student/invite paths.
- Define exact relationship-intention values and single/multi-select behaviour.
- Decide which lifestyle answers are public by default (recommended: private until user chooses visibility).
- Decide Hide Person reciprocal discovery policy and Incognito treatment of pending likes.

### Phase 1 — Onboarding UX (web-first)
- Build reusable question-step and selection-chip components.
- Reorganize the existing onboarding route without breaking authentication, age checks, student verification, invites or existing profile saves.
- Add optional relationship-intention, education/work, lifestyle and interests steps.
- Persist drafts safely and restore progress.
- Add Kinyarwanda/English translations.
- Test skip/back/resume, validation, mobile viewport and API failure states.

### Phase 2 — Profile and preference editing
- Show answers in profile only according to explicit visibility settings.
- Allow editing and clearing answers.
- Add Discovery Preferences with dealbreaker/preference distinction.

### Phase 3 — Privacy controls
- Implement server-side Snooze, Incognito and Hide Person.
- Add privacy settings UI, state indicators, durations, manage-hidden list and undo.
- Audit all profile-discovery surfaces for leaks.
- Add authorization and regression tests, including existing chat continuity.

### Phase 4 — Recommendation v1
- Implement hard exclusions first, then explainable ranking.
- Add diversity/recency safeguards and avoid repetitive recommendations.
- Instrument aggregate outcomes with privacy-conscious analytics.
- Evaluate recommendation quality before exposing any compatibility score.

### Phase 5 — Release and rollout
- Feature flags and staged rollout.
- Test English and Kinyarwanda, desktop and mobile web.
- Test existing accounts with incomplete optional profiles.
- Monitor errors, discovery pool size, report/block rates and user feedback.
- Only then port the proven experience to the native app and consider premium add-ons.

## 9. Acceptance criteria

- A member can skip every optional compatibility question and still reach the app.
- Skipped values remain null/unknown and never count as negative matches.
- A member can go back, edit answers and resume after refresh.
- Existing signup, authentication, age checks, student verification, invitation and profile editing continue working.
- Users can control which optional lifestyle details appear on their profile.
- Snooze removes the account from new discovery while preserving existing conversations.
- Incognito only exposes the account to people the member has actively liked, subject to eligibility and safety rules.
- Hide Person removes the target from the acting member's discovery without notifying them and without silently acting as a block.
- All visibility restrictions are enforced on the server and covered by tests.
- Kinyarwanda and English are supported.
- No database migration is shipped before schema and production compatibility are checked.
