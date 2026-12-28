# Homie brand guide v1.0 ("Garden City")

All assets live in `assets/brand/`; tokens in `assets/brand/tokens.json`; visual review in `docs/brand/preview.html` (screenshot `preview.png`). Rationale and sources: `docs/brand/research.md`.

## 1. Positioning

**Line:** *Find your people. Find your place.*
Short form for stores/ads: *Homes and flatmates, checked by real people.*
Promise: for students and the parents who worry, Homie makes the first month in a new city feel less scary: rooms we can vouch for, and flatmates who actually fit.
What we are not: a dating app, a classifieds board, a landlord. Never romantic framing, never urgency tricks.

Brand personality: **Warm** (a senior who has been there), **Trustworthy** (specific, honest about price and status), **A bit playful** (small smiles, never jokes at a stressful moment), **Local** (Bengaluru-aware, but Indian-wide).

## 2. Voice and tone

Principles: say the concrete thing; write for a 17-year-old and their parent in the same sentence; Indian English, simple words, no slang that dates in 6 months; humour only when stakes are low; never blame the user; never fake urgency.

| Moment | Do | Don't |
|---|---|---|
| Empty state: no homes in filters | "Nothing within 3 km yet. Try widening to 5 km, or save this search and we'll ping you when one opens." | "No results found." / "Oops! Nothing here :(" |
| Empty state: deck finished | "That's everyone nearby for now. New people join daily; check back tomorrow." | "You've run out of swipes!" |
| Empty state: no chats | "No chats yet. Say hi to someone you matched with, even a simple 'Hey!' works." | "You have no messages." |
| Error: network | "Couldn't reach Homie. Check your connection and try again. Your answers are saved." | "Error 500: something went wrong." |
| Error: upload | "That photo didn't upload. Try a smaller one (under 5 MB)." | "Upload failed. Invalid file." |
| Error: age gate | "Homie is for people 18 and over. If you're 18+, check your date of birth." | "You are not eligible." |
| Match moment | "You and Riya could be flatmates. 92% compatible: both early birds, both veg." CTA: "Say hi to Riya" | "It's a match!!! Start dating" / "Congratulations, you matched!" |
| Match: gentle nudge | "Not sure what to say? Ask about her usual wake-up time." | "Don't leave her hanging." |
| Onboarding: why we ask | "We ask about sleep and study habits so we can match you with people you'll actually get along with. You can change this anytime." | "Complete your profile to unlock features." |
| Onboarding: verification | "We check ID so everyone here is a real student. Your ID is never shown to others." | "Verification required." |
| Safety / report | "Thanks for telling us. A person at Homie will look at this within 24 hours." | "Your report has been submitted." |
| Price | "₹9,500 per month. Deposit ₹19,000 (refundable). No brokerage." | "From ₹9,500*" (hidden fees) |

Microcopy rules: sentence case everywhere (no Title Case, no ALL CAPS except the 13px "IT'S A MATCH" eyebrow); one exclamation mark per screen maximum; address the user as "you"; first names only for others; emoji sparingly (max one, only in celebratory moments); rupee symbol before the figure with Indian digit grouping (₹1,25,000); distances in km/min walk.

## 3. Logo

**Mark:** a rounded house silhouette with a face (two eyes, one smile) and a chimney. "Home" plus "homie". It is a single solid shape so it holds up at 24 px and as an app icon.
**Wordmark:** lowercase "homie", monoline rounded strokes constructed from circles and stems, drawn as SVG paths (no font needed). The dot on the i is Laterite.
**Lockup:** mark left, wordmark right, baselines aligned.

Files (`assets/brand/`): `logo-mark.svg`, `logo-wordmark.svg`, `logo-lockup.svg`; mono ink variants `*-mono.svg`; white variants `*-white.svg`; `app-icon.svg`, `adaptive-icon-foreground.svg`, `splash-icon.svg`; PNGs `app-icon.png` (1024, opaque RGB), `adaptive-icon-foreground.png` (1024, transparent), `splash-icon.png` (512, transparent), `logo-lockup.png` (1200 wide).

Rules:
- **Clear space:** at least the width of the chimney (about 15% of mark width) on all sides; for the lockup, the height of the "o" bowl.
- **Minimum size:** mark 20 px (digital) / 8 mm (print); lockup 88 px wide; wordmark alone 64 px wide.
- **Backgrounds:** colour logo on cream, surface or white. White logo on Canopy, ink or photos with a scrim. White on Laterite only at large sizes (white on #D1572A is about 4.1:1, so large sizes only; logotypes are exempt from text contrast but keep it big).
- **Use the mono variant** for single-colour print, stamps, favicons in dark UI chrome.
- **Don't:** recolour outside the variants; add outlines, shadows or gradients; rotate or stretch; replace the face; put the colour logo on busy photos; use the wordmark in another typeface; use the smiling face for error or safety states (swap to the plain mark or a neutral icon there).
- **Splash:** cream background (#F8F2E8), `splash-icon.png` centred at about 200 pt. Android adaptive icon: foreground `adaptive-icon-foreground.png` on background colour #0F6B57.

Suggested app.json wiring (for the app engineer, not applied here): `icon: ./assets/brand/app-icon.png`; android.adaptiveIcon.foregroundImage `./assets/brand/adaptive-icon-foreground.png`, backgroundColor `#0F6B57`; expo-splash-screen image `./assets/brand/splash-icon.png`, backgroundColor `#F8F2E8` (dark: `#101713`).

## 4. Colour system

Names: **Canopy** (primary), **Laterite** (accent), **Marigold** (spark), **Cream** (ground), **Ink** (text).

| Token | Light | Dark | Role |
|---|---|---|---|
| primary | `#0F6B57` | `#4FC9A5` | Buttons, links, selected tabs, scores |
| primaryText | `#FFFFFF` | `#06241C` | Text/icons on primary |
| primarySoft | `#DCEFE6` | `#173A30` | Chips, highlights, selected backgrounds |
| accent | `#A83F16` | `#F3946A` | Warm emphasis text, "2 spots left", match eyebrow |
| accentSoft | `#FAE2D3` | `#3D2316` | Warm chips, match glow |
| gold / goldSoft (extra) | `#F0B03A` / `#FDF0CF` | `#F0B03A` / `#3A2E10` | Decorative only (confetti, stars, logo chimney); never text |
| bg | `#F8F2E8` | `#101713` | App background (cream, never pure white) |
| surface | `#FFFCF7` | `#18221D` | Sheets, inputs, tab bar |
| surfaceRaised | `#FFFFFF` | `#212F28` | Cards (with soft shadow in light) |
| text | `#1B2822` | `#F3EFE6` | Body and headings |
| muted | `#586660` | `#A9B5AE` | Secondary text |
| border | `#E3D8C6` | `#2D3C34` | Hairlines (decorative; pair with other cues, not sole separator for controls) |
| skeleton | `#EADFCC` | `#25332B` | Loading placeholders |
| scrim | rgba(20,30,25,0.52) | rgba(0,0,0,0.62) | Modal overlay |
| success / successSoft | `#2F7A1F` / `#E1F1D8` | `#86D06F` / `#1C3317` | Verified, confirmed |
| warning / warningSoft | `#8A5700` / `#FCEDC6` | `#F3BD52` / `#392B0A` | Caution, pending |
| danger / dangerSoft | `#B91C3C` / `#FBE0E4` | `#FF8E9A` / `#401A20` | Errors, destructive, report |

Gradients (sparingly): **canopy** #17846D to #0B5444 (icon, hero), **sunrise** #F0B03A to #D1572A (match celebration accents), **matchGlow** #FDF0CF to #FAE2D3 (match screen), **photoScrim** transparent to 72% dark (text on listing photos).

Usage ratios: ~70% cream/surface, ~15% ink text, ~10% Canopy, ~4% Laterite, ~1% Marigold. Primary buttons are Canopy; never use Laterite for buttons or errors. Success (leaf green #2F7A1F) is deliberately yellower than Canopy; always pair status colour with an icon or label, never colour alone.

### Contrast (computed, WCAG relative luminance; script: any sRGB contrast calculator reproduces these)

Rule: every text colour must reach 4.5:1 on bg, surface and surfaceRaised; every coloured-on-soft pair 4.5:1.

**Light theme**

| Foreground | Background | Ratio | AA 4.5:1 |
|---|---|---|---|
| text | bg | 13.73 | pass |
| text | surface | 14.94 | pass |
| text | surfaceRaised | 15.29 | pass |
| muted | bg | 5.41 | pass |
| muted | surface | 5.89 | pass |
| muted | surfaceRaised | 6.03 | pass |
| primary | bg | 5.78 | pass |
| primary | surface | 6.29 | pass |
| primary | surfaceRaised | 6.44 | pass |
| accent | bg | 5.57 | pass |
| accent | surface | 6.06 | pass |
| accent | surfaceRaised | 6.20 | pass |
| success | bg | 4.81 | pass |
| success | surface | 5.23 | pass |
| success | surfaceRaised | 5.35 | pass |
| warning | bg | 5.48 | pass |
| warning | surface | 5.96 | pass |
| warning | surfaceRaised | 6.10 | pass |
| danger | bg | 5.72 | pass |
| danger | surface | 6.23 | pass |
| danger | surfaceRaised | 6.37 | pass |
| primaryText | primary | 6.44 | pass |
| primary | primarySoft | 5.38 | pass |
| accent | accentSoft | 4.98 | pass |
| success | successSoft | 4.53 | pass |
| warning | warningSoft | 5.25 | pass |
| danger | dangerSoft | 5.13 | pass |
| text | primarySoft | 12.77 | pass |
| text | accentSoft | 12.30 | pass |

**Dark theme**

| Foreground | Background | Ratio | AA 4.5:1 |
|---|---|---|---|
| text | bg | 15.86 | pass |
| text | surface | 14.24 | pass |
| text | surfaceRaised | 12.18 | pass |
| muted | bg | 8.59 | pass |
| muted | surface | 7.71 | pass |
| muted | surfaceRaised | 6.60 | pass |
| primary | bg | 8.87 | pass |
| primary | surface | 7.96 | pass |
| primary | surfaceRaised | 6.81 | pass |
| accent | bg | 8.02 | pass |
| accent | surface | 7.20 | pass |
| accent | surfaceRaised | 6.16 | pass |
| success | bg | 9.76 | pass |
| success | surface | 8.76 | pass |
| success | surfaceRaised | 7.50 | pass |
| warning | bg | 10.58 | pass |
| warning | surface | 9.50 | pass |
| warning | surfaceRaised | 8.13 | pass |
| danger | bg | 8.31 | pass |
| danger | surface | 7.46 | pass |
| danger | surfaceRaised | 6.38 | pass |
| primaryText | primary | 8.01 | pass |
| primary | primarySoft | 6.07 | pass |
| accent | accentSoft | 6.38 | pass |
| success | successSoft | 7.34 | pass |
| warning | warningSoft | 8.01 | pass |
| danger | dangerSoft | 6.91 | pass |
| text | primarySoft | 10.86 | pass |
| text | accentSoft | 12.62 | pass |

Non-text: border on bg is 1.27:1 (light) / 1.57:1 (dark) and is decorative; interactive controls must also use fill, shadow or a 3:1 stroke (e.g. primary at 5.78:1).

## 5. Typography

- **Display:** Bricolage Grotesque, `@expo-google-fonts/bricolage-grotesque`. Use weights **700 Bold** and **800 ExtraBold** only. Slightly quirky, warm, strong at large sizes; used for headlines, prices, scores.
- **Text:** Figtree, `@expo-google-fonts/figtree`. Weights **400 Regular, 500 Medium, 600 SemiBold, 700 Bold**. Friendly geometric, very legible at 12-17 px.
- Install: `npx expo install @expo-google-fonts/bricolage-grotesque @expo-google-fonts/figtree expo-font`. Load with `useFonts` and hold the splash until ready. Font names: `BricolageGrotesque_700Bold`, `BricolageGrotesque_800ExtraBold`, `Figtree_400Regular`, `Figtree_500Medium`, `Figtree_600SemiBold`, `Figtree_700Bold`.
- Both are SIL OFL licensed. Replace the current "system font with heavy weights" with these; on React Native set `fontFamily` per weight (don't use `fontWeight` with custom fonts).
- Respect Dynamic Type / font scale; cap headline scaling at 1.3x.

| Style | Font | Size / line | Tracking |
|---|---|---|---|
| display | Bricolage 800 | 34 / 38 | -0.6 |
| title1 | Bricolage 700 | 26 / 30 | -0.4 |
| title2 | Bricolage 700 | 20 / 25 | -0.2 |
| bodyLg | Figtree 400 | 17 / 25 | 0 |
| body | Figtree 400 | 15 / 22 | 0 |
| bodyStrong | Figtree 600 | 15 / 22 | 0 |
| label | Figtree 600 | 13 / 17 | +0.1 |
| caption | Figtree 500 | 12 / 16 | 0 |
| button | Figtree 700 | 16 / 20 | 0 |
| score | Bricolage 800 | 28 / 30 | -0.5 |

Sentence case throughout. Minimum text 12 px; avoid 12 px for anything essential.

Shape: card radius 20, sheet 28, button 16, input 14, chips and avatars full-round (current 20 px card radius and pill chips stay).

## 6. Iconography

Keep SF Symbols on iOS for system fidelity, but constrain: **rounded, 2 px-equivalent stroke weight (SF "regular"/"medium")**, outline for inactive, **filled** for active/selected (as in the tab bar). On Android use matching Material Symbols Rounded (outlined, weight 500) so both platforms read the same. Icons take text colour or Canopy; Laterite only on the saved heart. Corner rounding echoes the logo. Don't mix filled and outline in one group; don't draw custom icons that include the smiling-face motif (reserved for the logo).

## 7. Illustration and avatars

- **Avatars:** DiceBear Notionists or Open Peeps (CC0) as already planned. Place on a soft tinted circle from the palette (primarySoft, accentSoft, goldSoft), 3-4 px ring in bg colour when overlapping. Limit seeded skin/hair variety is fine but keep clothing colours to Canopy, Laterite, ink, cream and Marigold so avatars feel on-brand. Always allow every skin tone; never default to one.
- **Spot illustrations** (empty states, onboarding): flat shapes, no outlines, palette colours only, rounded corners, one Laterite or Marigold highlight, no stock-isometric buildings, no Lalbagh or Vidhana Soudha clip art. Characters are faceless or use the simple two-dots-and-smile language.
- **Celebration:** confetti is small round dots in Canopy, Laterite, Marigold; max 1.2 s; honour reduce-motion.
- **Decorative pattern (optional):** a quiet repeating roof-tile/leaf grid at 4-6% opacity on onboarding backgrounds.

## 8. Photography direction (listings)

Goal: parents should be able to judge safety and cleanliness from the photos.
- **Natural light, daytime, wide but not distorted.** No fish-eye; keep verticals straight; phone is fine if steady.
- **Required shots:** bed and storage, bathroom, kitchen or dining, entrance and security (gate, CCTV, intercom), building exterior with street, one common area. Optional: study desk, balcony, water purifier, laundry.
- **Honest:** no stock images, no heavy filters, no staged props. Show the real mess-free but lived-in state. Mark "Visited by Homie" only when a Homie person has been there.
- **Framing:** landscape 4:3 for the card cover (the card crops to about 4:3); keep the subject in the centre 70%. Avoid people's faces, document numbers and other residents' belongings; blur where unavoidable.
- **Grade:** neutral to slightly warm (+3 to +5 warmth), no crushed shadows. On the card, apply the `photoScrim` gradient so price text in white keeps 4.5:1.
- **People photos** (profiles): one clear face, no group shots as the first image; encourage a smile not a pose. Avatars are the fallback.

## 9. Motion principles

- **Under 300 ms** for every UI transition (fast 120, base 200, slow 280). Longer only for non-blocking celebration (match confetti up to 1.2 s, never blocking input).
- **Easing:** `cubic-bezier(0.2, 0.8, 0.2, 1)` (quick out). Springs for swipe release: stiffness ~220, damping ~22, no bounce beyond 4%.
- **Purposeful:** motion explains state (card leaves in the swipe direction; tab icon fills; chip selects with a 120 ms scale 0.96 to 1). No parallax, no looping decoration on content screens.
- **Match moment:** two avatars slide in and settle (240 ms), the house mark pops (scale 0.8 to 1, 200 ms) between them, confetti dots fade out. Light haptic (success) on arrival.
- **Haptics:** light impact on like/pass thresholds, success notification on match, none on errors except a single warning tick.
- **Respect Reduce Motion:** replace slides and confetti with a 120 ms crossfade.
- **Loading:** skeleton shimmer at 1.2 s period, only after 300 ms of waiting.

## 10. Implementation checklist for the app engineer

1. Map `assets/brand/tokens.json` (`light.colors`, `dark.colors`) into `src/theme/tokens.ts`; keys match the existing shape; extras are `gold`, `goldSoft`.
2. Add the two Google Font packages and load before first render.
3. Update `app.json` icon, adaptive icon, splash as noted in section 3.
4. Replace the #5B4BDB purple everywhere; verify no text uses `gold`.
5. Run lint, typecheck, and test both themes on one low-end Android.
