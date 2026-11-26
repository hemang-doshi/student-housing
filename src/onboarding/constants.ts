import type { AccommodationType } from '@matching/types';

export const BUDGET_MIN = 5000;
export const BUDGET_MAX = 100000;
export const BUDGET_STEP = 500;

export const ACCOMMODATION_LABELS: Record<AccommodationType, string> = {
  private_room: 'Private room', shared_room: 'Shared room', studio: 'Studio', '1bhk': '1 BHK', '2bhk': '2 BHK',
  '3bhk': '3 BHK', '4bhk_plus': '4+ BHK', pg: 'PG / co-living',
};
