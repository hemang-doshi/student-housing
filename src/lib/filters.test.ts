import { activeFilterCount, applyQuick, resultsSummary } from './filters';

describe('activeFilterCount', () => {
  it('is 0 with nothing selected', () => {
    expect(activeFilterCount({ areaIds: [], types: [] })).toBe(0);
  });
  it('counts the budget once, plus each area and type', () => {
    expect(activeFilterCount({ areaIds: ['a', 'b'], types: ['pg'], maxRent: 15000 })).toBe(4);
  });
});

describe('resultsSummary', () => {
  it('uses the singular for one home', () => {
    expect(resultsSummary(1, 0)).toBe('1 home matches your budget, areas and move-in date');
  });
  it('mentions active filters so people remember what they picked', () => {
    expect(resultsSummary(3, 2)).toBe('3 homes match · 2 filters on');
  });
});


describe('applyQuick', () => {
  const homes = [
    { genderPolicy: 'women', operator: null, title: 'Sri Sai Ladies PG', food: 'veg', listingKind: 'pg_bed' },
    { genderPolicy: 'any', operator: 'Zolo', title: 'Zolo Park View', food: 'both', listingKind: 'pg_bed' },
    { genderPolicy: 'men', operator: null, title: 'Balaji PG for Boys', food: 'none', listingKind: 'pg_bed' },
  ] as const;
  it('no quick filters keeps everything', () => expect(applyQuick([...homes], [])).toHaveLength(3));
  it('women only / co-living / food included combine with AND', () => {
    expect(applyQuick([...homes], ['women']).map((h) => h.title)).toEqual(['Sri Sai Ladies PG']);
    expect(applyQuick([...homes], ['coliving']).map((h) => h.title)).toEqual(['Zolo Park View']);
    expect(applyQuick([...homes], ['food']).map((h) => h.title)).toEqual(['Sri Sai Ladies PG', 'Zolo Park View']);
    expect(applyQuick([...homes], ['food', 'veg']).map((h) => h.title)).toEqual(['Sri Sai Ladies PG']);
  });
});
