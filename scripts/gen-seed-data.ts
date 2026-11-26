// Generates supabase/seed-data/properties.json and demo-profiles.json deterministically.
// Usage: deno run -A scripts/gen-seed-data.ts   (re-running produces identical files)
const areas: { id: string; name: string; lat: number; lng: number }[] = JSON.parse(await Deno.readTextFile('supabase/seed-data/areas.json'));
const unis: { id: string; nearAreas: string[] }[] = JSON.parse(await Deno.readTextFile('supabase/seed-data/universities.json'));

let seed = 20261126;
const rand = () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)];
const between = (lo: number, hi: number, step = 500) => Math.round((lo + rand() * (hi - lo)) / step) * step;
const uuid = () => {
  const h = Array.from({ length: 32 }, () => Math.floor(rand() * 16).toString(16)).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

// ---------- properties ----------
const KINDS = [
  { kind: 'pg_bed', type: 'pg', beds: 1, rent: [8000, 18000], title: (a: string) => `Co-living PG bed in ${a}` },
  { kind: 'room', type: 'private_room', beds: 1, rent: [12000, 25000], title: (a: string) => `Private room in a shared flat, ${a}` },
  { kind: 'room', type: 'shared_room', beds: 1, rent: [7000, 12000], title: (a: string) => `Twin-sharing room in ${a}` },
  { kind: 'whole', type: 'studio', beds: 0, rent: [15000, 26000], title: (a: string) => `Compact studio in ${a}` },
  { kind: 'whole', type: '1bhk', beds: 1, rent: [18000, 35000], title: (a: string) => `1 BHK apartment in ${a}` },
  { kind: 'whole', type: '2bhk', beds: 2, rent: [28000, 55000], title: (a: string) => `2 BHK flat in ${a}` },
  { kind: 'whole', type: '3bhk', beds: 3, rent: [40000, 80000], title: (a: string) => `Modern 3 BHK in ${a}` },
  { kind: 'whole', type: '4bhk_plus', beds: 4, rent: [60000, 100000], title: (a: string) => `Spacious 4 BHK house in ${a}` },
] as const;
const AMENITIES = ['wifi', 'washing_machine', 'parking', 'power_backup', 'ac', 'geyser', 'housekeeping', 'meals', 'gym', 'security', 'lift', 'fridge'];

const properties = Array.from({ length: 32 }, (_, i) => {
  const area = areas[i % areas.length];
  const k = KINDS[(i * 3) % KINDS.length];
  const rent = between(k.rent[0], k.rent[1]);
  const amenities = AMENITIES.filter(() => rand() < 0.45);
  if (k.kind === 'pg_bed' && !amenities.includes('meals')) amenities.push('meals');
  return {
    id: uuid(),
    title: k.title(area.name),
    description: `${k.title(area.name)}. ${k.kind === 'whole' ? 'Ideal for students sharing.' : 'Good for students.'} Close to buses and the metro feeder.`,
    listing_kind: k.kind,
    property_type: k.type,
    area_id: area.id,
    approx_lat: +(area.lat + (rand() - 0.5) * 0.012).toFixed(4),
    approx_lng: +(area.lng + (rand() - 0.5) * 0.012).toFixed(4),
    rent,
    deposit: k.kind === 'pg_bed' ? rent : rent * pick([2, 3, 6]),
    bedrooms: k.beds,
    bathrooms: Math.max(1, k.beds === 0 ? 1 : k.beds - (rand() < 0.5 ? 1 : 0)),
    furnished: k.kind !== 'whole' || rand() < 0.6,
    amenities,
    house_rules: { smoking: rand() < 0.2, pets: rand() < 0.35, guests: rand() < 0.75 },
    available_from: iso(2026, pick([12, 12, 1, 1, 2, 6, 7]) , pick([1, 1, 5, 15])).replace(/^2026-(0[1-7])/, '2027-$1'),
    min_lease_months: k.kind === 'pg_bed' ? 3 : 11,
    // Placeholder photos (picsum, seeded). Replace with real listing photos when landlords onboard.
    photos: [1, 2, 3].map((n) => `https://picsum.photos/seed/homie-${i}-${n}/800/600`),
    verified: rand() < 0.5,
    is_demo: true,
  };
});

// ---------- demo profiles ----------
const NAMES_F = ['Ananya', 'Diya', 'Ishita', 'Kavya', 'Meera', 'Nandini', 'Priya', 'Riya', 'Sneha', 'Tanvi', 'Aisha', 'Fatima', 'Sara', 'Neha', 'Pooja', 'Shreya', 'Lakshmi', 'Divya', 'Zoya', 'Ritika'];
const NAMES_M = ['Aarav', 'Arjun', 'Dev', 'Ishaan', 'Kabir', 'Karthik', 'Rahul', 'Rohan', 'Siddharth', 'Vikram', 'Aditya', 'Farhan', 'Nikhil', 'Pranav', 'Rehan', 'Sameer', 'Tejas', 'Varun', 'Yash', 'Joel'];
const COURSES = ['BCom', 'BBA', 'BTech CSE', 'BTech ECE', 'BSc Psychology', 'BA Economics', 'MBA', 'MSc Data Science', 'BDes', 'LLB', 'MTech AI', 'BCA'];
const BIOS = [
  'Pretty social and love cooking on weekends.', 'Quiet most days, gym in the mornings.', 'Into music, board games and filter coffee.',
  'Moving from Kochi, looking for chill flatmates.', 'Night owl, coder, keeps the kitchen clean.', 'Love trekking and dogs.',
  'Final year, mostly studying, occasional movie night.', 'From Delhi, new to Bengaluru, happy to explore.', '',
];

const demo = Array.from({ length: 40 }, (_, i) => {
  const female = i % 2 === 0;
  const name = female ? NAMES_F[(i / 2) | 0] : NAMES_M[(i / 2) | 0];
  const uni = unis[i % unis.length];
  const lo = between(7000, 22000, 1000);
  const areasPick = Array.from(new Set([pick(uni.nearAreas), pick(uni.nearAreas), ...(rand() < 0.4 ? [pick(areas).id] : [])]));
  const smoking = pick(['non', 'non', 'non', 'non', 'occasional', 'smoker'] as const);
  const food = pick(['veg', 'non_veg', 'non_veg', 'no_pref', 'vegan', 'veg'] as const);
  const pets = pick(['love', 'okay', 'okay', 'no'] as const);
  const deal: Record<string, boolean> = {};
  if (smoking === 'non' && rand() < 0.4) deal.smoking = true;
  if ((food === 'veg' || food === 'vegan') && rand() < 0.3) deal.food = true;
  if (pets === 'no' && rand() < 0.5) deal.pets = true;
  return {
    email: `demo${String(i + 1).padStart(2, '0')}@homie.test`,
    auto_like_back: i % 8 < 3, // 15 of 40
    profile: {
      first_name: name,
      dob: iso(2000 + Math.floor(rand() * 8), 1 + Math.floor(rand() * 12), 1 + Math.floor(rand() * 28)),
      gender: female ? 'female' : 'male',
      photo_url: `https://api.dicebear.com/9.x/notionists/png?seed=${encodeURIComponent(name + i)}&size=256`,
      university_id: uni.id,
      course: pick(COURSES),
      study_year: 1 + Math.floor(rand() * 4),
      graduation_year: 2027 + Math.floor(rand() * 4),
      bio: pick(BIOS) || null,
      university_verified: rand() < 0.6,
      identity_verified: rand() < 0.4,
    },
    preferences: {
      looking_for: pick([['flatmates'], ['room', 'flatmates'], ['apartment', 'flatmates'], ['room']]),
      areas: areasPick,
      near_university: rand() < 0.5,
      budget_min: lo,
      budget_max: lo + between(3000, 10000, 1000),
      move_in: iso(pick([2026, 2027, 2027]), pick([1, 1, 2, 6, 7, 12]), 1).replace(/^2026-(0[1-7])/, '2027-$1'),
      duration_months: pick([6, 12, 12, null, 11 > 10 ? 9 : 3]),
      accommodation_types: pick([['private_room', 'pg'], ['private_room', '2bhk', '3bhk'], ['pg'], ['shared_room', 'pg'], ['private_room']]),
      flatmate_gender: rand() < 0.35 ? 'same' : 'any',
    },
    lifestyle: {
      cleanliness: 1 + Math.floor(rand() * 5),
      sleep: pick(['early', 'normal', 'night', 'night'] as const),
      noise: pick(['quiet', 'moderate', 'social'] as const),
      social: pick(['private', 'balanced', 'very_social'] as const),
      guests: pick(['never', 'sometimes', 'often'] as const),
      smoking, food, pets,
      study: pick(['quiet', 'normal', 'dont_mind'] as const),
      personality: pick(['quiet_space', 'hang_out', 'balance'] as const),
      deal_breakers: deal,
    },
  };
});

await Deno.writeTextFile('supabase/seed-data/properties.json', JSON.stringify(properties, null, 2) + '\n');
await Deno.writeTextFile('supabase/seed-data/demo-profiles.json', JSON.stringify(demo, null, 2) + '\n');
console.log(`properties: ${properties.length}, demo profiles: ${demo.length}, auto-like-back: ${demo.filter((d) => d.auto_like_back).length}`);
