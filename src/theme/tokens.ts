/**
 * Design tokens. See docs/design/ux-principles-audit.md for the rules behind these values.
 *
 * - Every text colour passes WCAG AA (4.5:1) on `bg` and `surface`.
 * - One saturated accent (`primary`) is reserved for the main action on a screen (Von Restorff);
 *   selected filters use the soft tint so the CTA stays the thing that stands out.
 * - Borders are translucent so they blend on any surface.
 */
export const tokens = {
  // "Garden City" brand (docs/brand/brand-guide.md). Canopy green = trust + actions, Laterite = warmth + match moments,
  // Marigold = decorative only. Every text colour passes WCAG AA on bg and surface (ratios in the brand guide).
  colors: {
    primary: '#0F6B57',
    primaryText: '#FFFFFF',
    primarySoft: '#DCEFE6',
    accent: '#A83F16',
    accentSoft: '#FAE2D3',
    gold: '#F0B03A',
    goldSoft: '#FDF0CF',
    bg: '#F8F2E8',
    surface: '#FFFCF7',
    surfaceRaised: '#FFFFFF',
    text: '#1B2822',
    muted: '#586660',
    border: 'rgba(27, 40, 34, 0.12)',
    skeleton: '#EADFCC',
    scrim: 'rgba(20, 30, 25, 0.52)',
    success: '#2F7A1F',
    successSoft: '#E1F1D8',
    warning: '#8A5700',
    warningSoft: '#FCEDC6',
    danger: '#B91C3C',
    dangerSoft: '#FBE0E4',
  },
  gradients: {
    canopy: ['#17846D', '#0B5444'] as const,
    sunrise: ['#F0B03A', '#D1572A'] as const,
    matchGlow: ['#FDF0CF', '#FAE2D3'] as const,
    photoScrim: ['rgba(14,22,18,0)', 'rgba(14,22,18,0.72)'] as const,
  },
  /** Font family names as registered by useFonts in src/app/_layout.tsx. */
  fonts: {
    display: 'BricolageGrotesque_800ExtraBold',
    displayBold: 'BricolageGrotesque_700Bold',
    body: 'Figtree_400Regular',
    bodyMedium: 'Figtree_500Medium',
    bodySemibold: 'Figtree_600SemiBold',
    bodyBold: 'Figtree_700Bold',
  },
  spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 },
  radii: { sm: 8, md: 12, lg: 20, pill: 999 },
  font: { body: 16, small: 13, title: 24, hero: 34 },
  /** Minimum touch target (Apple HIG 44pt, Fitts's law). */
  hit: 44,
  /** UI motion stays under 300ms; frequent actions get the shortest. */
  motion: { fast: 120, base: 200, slow: 280, stagger: 40 },
} as const;

/** Nested corners: inner radius = outer radius − padding, never below 0. */
export const innerRadius = (outer: number, padding: number) => Math.max(outer - padding, 0);
