import { foodLabel, genderLabel, kindOfListing, priceLabel, unitLabel } from './listing';

describe('listing labels', () => {
  it('prices PG beds "from" the cheapest bed and flags estimates', () => {
    expect(priceLabel({ rent: 9500, rentIsEstimate: true, listingKind: 'pg_bed', units: [{ kind: 'triple', ac: false, rent: 9500, deposit: null }, { kind: 'single', ac: false, rent: 16000, deposit: null }] }))
      .toEqual({ amount: '₹9,500', unit: '/bed', prefix: 'from', estimate: true });
    expect(priceLabel({ rent: 30000, rentIsEstimate: false, listingKind: 'whole', units: [] }))
      .toEqual({ amount: '₹30,000', unit: '/month', prefix: null, estimate: false });
  });
  it('names units the way Bengaluru PGs advertise them', () => {
    expect(unitLabel({ kind: 'double', ac: false })).toBe('Twin sharing');
    expect(unitLabel({ kind: 'single', ac: true })).toBe('Single room · AC');
    expect(unitLabel({ kind: 'triple', ac: false })).toBe('Triple sharing');
  });
  it('gender, food and kind labels', () => {
    expect(genderLabel('women')).toBe('Women only');
    expect(genderLabel('any')).toBeNull();
    expect(foodLabel('veg', 3)).toBe('Veg meals · 3/day');
    expect(foodLabel('none', 0)).toBe('No food');
    expect(foodLabel(null, null)).toBeNull();
    expect(kindOfListing({ operator: 'Zolo', title: 'Zolo Park View', listingKind: 'pg_bed' })).toBe('Co-living');
    expect(kindOfListing({ operator: null, title: 'Akshaya Ladies Hostel', listingKind: 'pg_bed' })).toBe('Hostel');
    expect(kindOfListing({ operator: null, title: 'Sri Sai PG', listingKind: 'pg_bed' })).toBe('PG');
  });
});
