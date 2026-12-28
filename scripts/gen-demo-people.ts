// Generates supabase/seed-data/demo-profiles.json: 160 believable demo students (deterministic).
// Homes are real (scripts/ingest); people stay demo until real students sign up.
// Usage: deno run -A scripts/gen-demo-people.ts && deno run -A scripts/seed.ts
const areas: { id: string; neighbors: string[] }[] = JSON.parse(await Deno.readTextFile('supabase/seed-data/areas.json'));
const unis: { id: string; nearAreas: string[] }[] = JSON.parse(await Deno.readTextFile('supabase/seed-data/universities.json'));

let s = 20261201;
const rand = () => ((s = (s * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)];
const between = (lo: number, hi: number, step: number) => lo + Math.floor(rand() * ((hi - lo) / step + 1)) * step;
const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

// Regional name pools (first names only are shown in the app). Weighted toward South India, ~35% from elsewhere.
const REGIONS = [
  { home: ['Mysuru', 'Mangaluru', 'Hubballi', 'Davanagere', 'Udupi', 'Shivamogga'], w: 4,
    f: ['Ananya', 'Spoorthi', 'Kavya', 'Shreya', 'Bhoomika', 'Chaitra', 'Deeksha', 'Sanjana', 'Prarthana', 'Varsha'],
    m: ['Karthik', 'Prajwal', 'Rakshith', 'Abhishek', 'Chiranth', 'Darshan', 'Manoj', 'Pavan', 'Sudeep', 'Vinay'] },
  { home: ['Chennai', 'Coimbatore', 'Madurai', 'Trichy', 'Salem'], w: 3,
    f: ['Divya', 'Harini', 'Janani', 'Keerthana', 'Nivetha', 'Swathi', 'Aishwarya', 'Lakshmi', 'Mythili', 'Sowmya'],
    m: ['Arun', 'Gokul', 'Hari', 'Karthikeyan', 'Naveen', 'Pradeep', 'Santhosh', 'Vignesh', 'Surya', 'Ashwin'] },
  { home: ['Hyderabad', 'Vijayawada', 'Visakhapatnam', 'Warangal', 'Tirupati'], w: 3,
    f: ['Sravani', 'Bhavana', 'Harika', 'Lasya', 'Mounika', 'Pranathi', 'Sahithi', 'Tejaswini', 'Keerthi', 'Ramya'],
    m: ['Sai Teja', 'Charan', 'Nikhil', 'Pavan Kalyan', 'Rohith', 'Sandeep', 'Srikanth', 'Venkat', 'Abhiram', 'Harsha'] },
  { home: ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur', 'Kottayam'], w: 2,
    f: ['Anjali', 'Gopika', 'Meera', 'Nimisha', 'Parvathy', 'Aiswarya', 'Devika', 'Nayana', 'Sneha', 'Riya'],
    m: ['Adarsh', 'Akhil', 'Arjun', 'Jithin', 'Nandu', 'Sreerag', 'Vishnu', 'Abhinav', 'Joel', 'Midhun'] },
  { home: ['Pune', 'Mumbai', 'Nagpur', 'Nashik'], w: 1,
    f: ['Sakshi', 'Rutuja', 'Gauri', 'Aditi', 'Mrunal'], m: ['Omkar', 'Tejas', 'Aniket', 'Siddhesh', 'Pranav'] },
  { home: ['Delhi', 'Lucknow', 'Jaipur', 'Patna', 'Bhopal', 'Chandigarh'], w: 2,
    f: ['Ishita', 'Aanya', 'Tanvi', 'Riddhi', 'Muskan', 'Simran', 'Khushi', 'Shruti'], m: ['Aarav', 'Kabir', 'Rohan', 'Yash', 'Aditya', 'Harsh', 'Shivam', 'Ayush'] },
  { home: ['Kolkata', 'Bhubaneswar', 'Guwahati', 'Shillong'], w: 1,
    f: ['Srijita', 'Ankita', 'Riya', 'Tanisha', 'Lalremruati'], m: ['Sayan', 'Arnab', 'Debojit', 'Rishav', 'Bikash'] },
] as const;
const weighted = REGIONS.flatMap((r) => Array(r.w).fill(r)) as (typeof REGIONS)[number][];

const COURSES: Record<string, string[]> = {
  engineering: ['BTech CSE', 'BTech ECE', 'BE Mechanical', 'BE ISE', 'BTech AI & ML', 'MTech VLSI', 'BE Civil'],
  general: ['BCom', 'BBA', 'BA Economics', 'BSc Psychology', 'BA Journalism', 'BCA', 'MBA', 'MA English', 'BSc Data Science', 'BDes'],
  research: ['MSc Physics', 'PhD Aerospace', 'MTech CDS', 'MSc Chemistry'],
};
const UNI_KIND: Record<string, keyof typeof COURSES> = { pes: 'engineering', rvce: 'engineering', bmsce: 'engineering', msrit: 'engineering', iisc: 'research' };

const VIBES = [
  'Gym at 7, lectures, then usually cooking something.', 'Mostly in the library, but up for chai and long walks.',
  'Weekend trekker (Nandi Hills, Skandagiri, you name it).', 'I play guitar badly but quietly, promise.',
  'Big on clean kitchens and shared grocery runs.', 'Into anime, badminton and Sunday dosa runs.',
  'Interning in Koramangala, back late on weekdays.', 'Early riser, plants person, will water yours too.',
  'Cricket on weekends, Netflix on weeknights.', 'Love cooking for people, terrible at washing up (working on it).',
  'Quiet most days, social on Fridays.', 'Reader, runner, filter coffee loyalist.', 'Learning Kannada, slowly. Ask me how it\'s going.',
  'Part-time content creator, so good lighting matters to me.', 'Football fan and occasional board-game host.',
];
const SEEKING = [
  'Looking for chill flatmates near campus.', 'Want a PG with decent food and fast Wi-Fi.', 'Happy to share a double room with the right person.',
  'Looking for 1–2 people to take a 2BHK together.', 'Need somewhere quiet enough to study.', 'Prefer someone who doesn\'t mind late nights.',
  'Would love a place with a balcony.', 'Flexible on area if the commute is under 40 min.',
];
const AVATAR_BG = ['dcefe6', 'fae2d3', 'fdf0cf', 'e8e2f5', 'e0ecf7'];

const demo = Array.from({ length: 160 }, (_, i) => {
  const female = i % 2 === 0;
  const region = pick(weighted);
  const name = pick(female ? region.f : region.m);
  const home = pick(region.home);
  const uni = unis[i % unis.length];
  const near = Array.from(new Set(uni.nearAreas.flatMap((a) => [a, ...(areas.find((x) => x.id === a)?.neighbors ?? [])])));
  const areasPick = Array.from(new Set([pick(uni.nearAreas), pick(near), ...(rand() < 0.35 ? [pick(near)] : [])]));
  const wantsFlat = rand() < 0.25;
  const lo = wantsFlat ? between(12000, 20000, 1000) : between(6000, 13000, 500);
  const smoking = pick(['non', 'non', 'non', 'non', 'non', 'occasional', 'smoker'] as const);
  const food = pick(['veg', 'veg', 'non_veg', 'non_veg', 'no_pref', 'vegan'] as const);
  const pets = pick(['love', 'okay', 'okay', 'no'] as const);
  const deal: Record<string, boolean> = {};
  if (smoking === 'non' && rand() < 0.4) deal.smoking = true;
  if ((food === 'veg' || food === 'vegan') && rand() < 0.3) deal.food = true;
  if (pets === 'no' && rand() < 0.5) deal.pets = true;
  const year = 1 + Math.floor(rand() * 4);
  const bio = rand() < 0.08 ? null : `From ${home}. ${pick(VIBES)} ${pick(SEEKING)}`;
  return {
    email: `demo${String(i + 1).padStart(2, '0')}@homie.test`,
    auto_like_back: rand() < 0.35,
    profile: {
      first_name: name,
      dob: iso(2001 + Math.floor(rand() * 7), 1 + Math.floor(rand() * 12), 1 + Math.floor(rand() * 28)),
      gender: female ? 'female' : 'male',
      photo_url: `https://api.dicebear.com/9.x/notionists/png?seed=${encodeURIComponent(`${name}-${i}`)}&size=256&backgroundColor=${pick(AVATAR_BG)}${female ? '&beardProbability=0' : ''}`,
      university_id: uni.id,
      course: pick(COURSES[UNI_KIND[uni.id] ?? 'general']),
      study_year: year,
      graduation_year: 2026 + (5 - year),
      bio,
      university_verified: rand() < 0.6,
      identity_verified: rand() < 0.4,
    },
    preferences: {
      looking_for: wantsFlat ? pick([['apartment', 'flatmates'], ['flatmates']]) : pick([['room'], ['room', 'flatmates'], ['flatmates']]),
      areas: areasPick,
      near_university: rand() < 0.6,
      budget_min: lo,
      budget_max: lo + (wantsFlat ? between(4000, 10000, 1000) : between(2000, 6000, 500)),
      move_in: pick(['2026-12-15', '2027-01-01', '2027-01-15', '2027-02-01', '2027-06-01', '2027-07-01']),
      duration_months: pick([6, 12, 12, 9, null]),
      accommodation_types: wantsFlat ? pick([['2bhk', '3bhk'], ['private_room', '2bhk']]) : pick([['pg'], ['pg', 'shared_room'], ['pg', 'private_room']]),
      flatmate_gender: rand() < 0.4 ? 'same' : 'any',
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

await Deno.writeTextFile('supabase/seed-data/demo-profiles.json', JSON.stringify(demo, null, 2) + '\n');
const bios = new Set(demo.map((d) => d.profile.bio).filter(Boolean));
console.log(`demo profiles: ${demo.length}, unique bios: ${bios.size}, auto-like-back: ${demo.filter((d) => d.auto_like_back).length}`);
