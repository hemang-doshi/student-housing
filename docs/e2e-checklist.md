# End-to-end checklist (two simulators)

Run after `db push`, function deploys and `scripts/seed.ts`. Tick each box, or file a follow-up with exact steps.

## Spec goals
- [ ] Test account 1 goes from sign-in to Home in under 3 minutes
- [ ] Kill the app at the budget step and reopen: it resumes at budget with answers kept
- [ ] Homes: ranked listings with a match %, ✓ reasons and per-person rent. Changing the budget filter changes the results
- [ ] Property page: "Why" breakdown, map pin, house rules, "Need flatmates? N compatible people…" → opens People for that home
- [ ] People: "We found N people…", cards with a match % and chips. "Why am I seeing this?" opens the breakdown with ✓/⚠ lines and a summary
- [ ] Like a demo student with auto-like-back: "It's a match!" appears after about 1.5 s
- [ ] Pass removes the card, and it doesn't come back on refresh
- [ ] Test 1 and test 2 (two simulators) like each other. Messages arrive on the other device within 2 s. A photo and a shared home card both work
- [ ] Save a home: it appears in Saved. Unsave works
- [ ] Report a user: a row appears in `reports`
- [ ] Badges: university (dev code) and identity (stub) show on the profile. The `id-checks` bucket is empty afterwards
- [ ] Edit budget in Profile: Homes results change
- [ ] Delete account: you're signed out, and the profile row is gone
- [ ] `events` has rows for view_property, view_profile, like, pass, save, message_sent, match_shown, match_results_served

## Review Focus
- [ ] Half-finished profile (quit during lifestyle): no crash, and scores show neutral categories
- [ ] Budget with min = max in onboarding: allowed, and the matching works
- [ ] Double-tap Like: one match, one conversation
- [ ] Block in the middle of a chat: the other side's open chat closes within 15 s. Each person disappears from the other's People and Matches
- [ ] Studio listing: ₹/person equals the rent

## Push notifications
- Deferred to the dev-client iteration (see ledger ruling), together with ML Kit and the real verification service.
