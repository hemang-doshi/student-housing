export type HomeFilters = { areaIds: string[]; types: string[]; maxRent?: number };

export function activeFilterCount(f: HomeFilters) {
  return f.areaIds.length + f.types.length + (f.maxRent === undefined ? 0 : 1);
}

export function resultsSummary(results: number, filtersOn: number) {
  const homes = `${results} ${results === 1 ? 'home' : 'homes'}`;
  const verb = results === 1 ? 'matches' : 'match';
  if (filtersOn === 0) return `${homes} ${verb} your budget, areas and move-in date`;
  return `${homes} ${verb} · ${filtersOn} ${filtersOn === 1 ? 'filter' : 'filters'} on`;
}

export type QuickFilter = 'women' | 'men' | 'coliving' | 'food' | 'veg';
export const QUICK_FILTERS: { id: QuickFilter; label: string }[] = [
  { id: 'women', label: 'Women only' }, { id: 'men', label: 'Men only' }, { id: 'coliving', label: 'Co-living' },
  { id: 'food', label: 'Food included' }, { id: 'veg', label: 'Pure veg' },
];
type Quickable = { genderPolicy: string; operator: string | null; title: string; food: string | null };

/** Client-side refinements on top of the server's match results. All selected filters must hold. */
export function applyQuick<T extends Quickable>(homes: T[], quick: QuickFilter[]): T[] {
  return homes.filter((h) => quick.every((q) =>
    q === 'women' ? h.genderPolicy === 'women'
      : q === 'men' ? h.genderPolicy === 'men'
        : q === 'coliving' ? Boolean(h.operator) || /co-?living/i.test(h.title)
          : q === 'food' ? Boolean(h.food) && h.food !== 'none'
            : h.food === 'veg'));
}
