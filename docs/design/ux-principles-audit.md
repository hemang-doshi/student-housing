# Homie UX principles audit (2026-11-27)

What this covers: the UI/UX rules collected from Instagram design reels plus standard HCI references, each checked against the Homie student app, with what was changed.

## Sources

**Instagram reels.** I searched Instagram for "ui ux design tips" on 2026-11-27 and read the captions of about 45 reels. Eight had their tips written out in full in the caption. Most of the rest only had them inside the video, or were "comment X for the link" posts, so they gave nothing to apply.

- @bendoescareer: 19 motion and UX terms.
- @charles.unemployed: three posts (20 laws of UX, 20 animation and UX laws, 10 CSS design rules).
- @agenticmatt: mobile UX rules 6–15.
- @motionuiinterface: 6 laws, each with a side-by-side proof.
- Cecilia Kim: the "premium app" details list.
- Adilet: replacing spinners with states that say what's happening.

**Standard references,** used to check the reels against:

- Nielsen's 10 usability heuristics.
- Apple Human Interface Guidelines: 44pt touch targets, SF Symbols, Dynamic Type, haptics.
- WCAG 2.2 AA: 4.5:1 text contrast.
- Jon Yablonski's Laws of UX, which many of the reels paraphrase.

**A caveat on the reels.** Reels are a low-rigour source. Several tips are web-only (`100dvh`, OKLCH gradients, `mix-blend-mode`), and a few are taste rather than evidence. Each tip below is marked applied, already met, not applicable, or deferred.

## Applied in this pass

| Principle (source) | What changed | Where |
|---|---|---|
| **Contrast, WCAG AA** (reference) | The green and amber text colours were 3.5:1 on white, which fails AA. They are now 5.5:1. Every text token is annotated with its ratio. | `src/theme/tokens.ts` |
| **Alpha borders** (Charles Liu) | Borders and skeletons are now translucent instead of solid hex, so they blend on any surface. | tokens |
| **Nested corner radii** (Charles Liu) | Added `innerRadius(outer, padding)` and used it for the Saved row photos. | tokens, `src/app/(tabs)/saved.tsx` |
| **Von Restorff / one accent** (Diego Aranda, Laws of UX) | Selected filter chips moved from solid purple to a soft tint with a ✓. Solid purple is now only on the primary action. | `src/components/ui.tsx` Chip |
| **Never a blank loading screen** (Matt rule 7; skeleton-over-spinner, Cecilia Kim) | Spinners were replaced with skeletons that match the layout, and they hold still with Reduce Motion on. Covered screens: Home list, People deck, Saved, Matches, property, person and profile. | `Skeleton`, `DetailSkeleton` |
| **Empty states that offer the next step** (Nielsen: help users recover) | Matches, Saved, People ("all caught up"), no-results and error states now have an icon, a title, a reason and a single action. | `EmptyState` |
| **Haptics** (Cecilia Kim; Apple HIG) | A small vocabulary: a selection tick for chips and tabs, a light tap for primary buttons, like/pass and save, a medium tick when a swipe crosses its threshold, and a success haptic for a match or finishing onboarding. | `src/lib/haptics.ts` |
| **Frequency of use** (Emil Kowalski via @bendoescareer) | Feedback is lightest on the most frequent actions. Only the first 4 list rows animate in. | HomesList |
| **Button press feedback / Doherty threshold** (Cecilia Kim; Laws of UX) | Buttons and cards scale to 0.97 while pressed (120ms in, 200ms out), so there's a response inside 400ms. | `PressableScale` |
| **Animations under 300ms; slow in, slow out** (@bendoescareer) | Motion tokens are `fast` 120, `base` 200 and `slow` 280, with springs for physical motion. | tokens |
| **Staggering** (@bendoescareer) | The first screenful of homes fades up one card after another, 40ms apart. | HomesList |
| **Exaggeration, anticipation, interruptible motion** (@bendoescareer, Charles Liu) | The swipe card shows a LIKE/PASS stamp that fades in with drag distance, so the outcome is visible before release. A committed card flies off; one short of the threshold springs back and can be grabbed again mid-spring. | `SwipeableCard`, `swipeMath.ts` |
| **Origin awareness** (@bendoescareer) | The card tilts the opposite way when it's grabbed from the bottom half, like a real card pivoting under your finger. | SwipeableCard |
| **Closure: let the next card peek** (@motionuiinterface) | Filter chip rows run edge to edge so a cut-off chip hints there's more. A card shell sits under the swipe card so the deck reads as a stack. | HomesList, SwipeDeck |
| **Peak-end rule** (Charles Liu, @bendoescareer) | The match screen is the app's one big celebration: the title and avatar spring in, then the text and actions follow, with a success haptic. Finishing onboarding also gets a success haptic. | `src/app/match/[matchId].tsx`, verify step |
| **Goal-gradient / Zeigarnik** (Charles Liu) | Onboarding now shows "Step 3 of 12". The progress bar animates from the previous step's length, and screen readers hear "N steps left". | `StepScaffold` |
| **Recognition over recall** (Laws of UX) | The results line says "3 homes match · 2 filters on", and a "Clear (n)" chip appears when filters are on. | HomesList, `src/lib/filters.ts` |
| **Tapping the active tab scrolls to top** (Matt rule 9) | Added to the Home list, Saved and Matches. | `useScrollToTop` |
| **Preserve state when you come back** (Matt rule 8) | Switching Homes ⇄ People no longer unmounts the other side, so filters, scroll position and the deck position survive. | `src/app/(tabs)/home.tsx` |
| **Optimistic updates** (Matt rule 11) | Saving was already optimistic. It now also gives haptic feedback, and an error haptic if it rolls back. | HomesList, Saved |
| **Bottom sheets dismiss with a swipe down** (Matt rule 14) | The report sheet gets a grabber, swipe-to-dismiss and an accessible backdrop. | `ReportSheet` |
| **Jakob's law / icon weight matches text** (Charles Liu) | Emoji tab and segment icons were replaced with SF Symbols, filled when active, with emoji fallbacks. | tabs layout, `Icon` |
| **Fitts's law / bigger hit areas** (Laws of UX; HIG 44pt) | Save hearts are 36pt visually with a 52pt hit area. The Saved-row heart is 44pt and chips are at least 40pt plus hitSlop. The segment control and onboarding header are 44pt. | various |
| **Dynamic Type** (Cecilia Kim; HIG) | Buttons and inputs use `minHeight` instead of a fixed `height`, so large text grows the control instead of clipping it. | ui.tsx |
| **Accessibility labels** (HIG) | Cards read as one sentence ("…₹13,000 a month in Koramangala, 100 percent match"). Titles are headers, errors are live regions, and the progress bar has a value. | various |
| **Launch screen matches the app** (Cecilia Kim) | The splash background was Expo's default blue (#208AEF) and now matches the app background. | `app.json` |
| **Hick's law / cognitive load** (Laws of UX) | Person cards show 3 lifestyle chips, not 4, and home cards show 2 reasons. | PersonCard, PropertyCard |

## Bug found along the way

- **Unreadable match-screen buttons.** "Find homes together" and "Keep browsing" were purple text on the purple background. They now use a new `inverse` button variant.

## Already met before this pass

- **Rule 6:** X closes a modal, while ← goes back. The match screen is a modal.
- **Rule 12:** drafts are saved automatically (the onboarding draft is persisted per user).
- **Rule 13:** permissions are asked in context (camera and photos only on the verify and photo steps).
- **Rule 15:** deep links open the exact content (`share/[propertyId]`).
- **Progressive disclosure:** "Why am I seeing this?" leads to the full breakdown.
- **Default effect:** the budget slider and other onboarding answers start from sensible defaults.

## Not applicable to a native app

These are web-only CSS techniques: `100dvh`, OKLCH palettes and gradients, `mix-blend-mode` on product shots, carousel edge masks, blurring the outgoing icon in a swap, smooth-scroll libraries (Lenis, GSAP) and WebGL backgrounds. Matt's rule 10 (prefetch the next page) is also out, because the matching functions return at most a few dozen results with no pagination yet.

## Deferred, with reasons

- **Dark mode** ("show depth with lighter surfaces").
  - **The problem:** the tokens are light-only, while `app.json` said `automatic` and the status bar is hard-set to dark. In system dark mode, that mismatch makes the app look broken.
  - **Now:** the app is pinned to `light` until there's a dark palette.
  - **Next:** a full dark theme means moving every StyleSheet to theme-aware colours. That's its own piece of work.
- **Rolling numbers, Face ID lock, alternate app icons.** These are nice, but not where students spend their time.
- **Real listing photos.** Placeholder photos (one is a vulture) undercut the aesthetic-usability effect more than anything on this list. This needs real data, not code.
- **Animated "thinking" states instead of spinners in chat.** The skeletons cover loading for now.
