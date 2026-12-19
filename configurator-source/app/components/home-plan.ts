export const kits = {
  ai: {name: 'AI Kit', price: 4999},
  camera: {name: 'AI + Camera Kit', price: 9999},
} as const;

export type Kit = keyof typeof kits;
export const defaultDoorSensors = 3;
export const defaultCameraZones = 2;
export type HomeType = '' | 'apartment' | 'townhouse' | 'single-family' | 'other';
export type GoalId = 'lighting' | 'comfort' | 'entry' | 'presence' | 'voice' | 'existing';
export type CameraCoverage = 'none' | 'entry' | 'perimeter' | 'custom';
export const coreGoals: GoalId[] = ['lighting', 'comfort', 'entry', 'presence'];
export type ScopeKey = 'rooms' | 'exteriorDoors' | 'windows' | 'smartLights' | 'thermostats' | 'doorbells' | 'presenceZones';
type ScopeCounts = Record<ScopeKey, number>;
export type ScopeDraft = ScopeCounts & {
  homeType: HomeType;
  bedrooms: number;
  levels: number;
  planMode: 'undecided' | 'guided' | 'selected';
  goals: GoalId[];
  edits: Partial<ScopeCounts>;
  cameraCoverage: CameraCoverage;
  cameraZones: number;
  previousCamera?: {cameraCoverage: Exclude<CameraCoverage, 'none'>; cameraZones: number};
};

export function kitFromQuery(search: string): Kit | null {
  const key = new URLSearchParams(search).get('kit');
  return key === 'ai' || key === 'camera' ? key : null;
}

export const planLink = {
  version: '1',
  required: ['plan', 'kit', 'home', 'bedrooms', 'levels'],
  kit: Object.keys(kits),
  home: ['apartment', 'townhouse', 'single-family', 'other'],
  goals: [...coreGoals, 'voice', 'existing'],
  integers: {
    bedrooms: [0, 30], levels: [1, 8], rooms: [1, 80], exteriorDoors: [1, 40],
    windows: [0, 180], smartLights: [0, 240], thermostats: [0, 12], doorbells: [0, 8],
    presenceZones: [0, 80], cameraZones: [1, 40],
  },
} as const;

// Fragments describe scope only. Never deserialize a draft, price, contact or consent.
export function readPlanLink(hash: string, blank: ScopeDraft): ScopeDraft | null {
  if (!hash.startsWith('#plan=') || hash.length > 512) return null;
  const params = new URLSearchParams(hash.slice(1));
  if (planLink.required.some(key => !params.has(key)) || params.get('plan') !== planLink.version) return null;
  const kit = kitFromQuery(hash.slice(1));
  const homeType = planLink.home.find(id => id === params.get('home'));
  if (!kit || !homeType || (kit !== 'camera' && params.has('cameraZones'))) return null;
  const goals: GoalId[] = [];
  for (const item of params.has('goals') ? params.get('goals')!.split(',') : []) {
    const goal = planLink.goals.find(id => id === item);
    if (!goal || goals.includes(goal)) return null;
    goals.push(goal);
  }
  let draft = selectKit<ScopeDraft>({...blank, homeType, planMode: goals.length ? 'selected' : 'guided', goals}, kit);
  for (const [key, value] of params) {
    if (params.getAll(key).length !== 1) return null;
    if (['plan', 'kit', 'home', 'goals'].includes(key)) continue;
    if (!Object.hasOwn(planLink.integers, key) || !/^(0|[1-9][0-9]*)$/.test(value)) return null;
    const field = key as keyof typeof planLink.integers;
    const [min, max] = planLink.integers[field];
    const count = Number(value);
    if (count < min || count > max) return null;
    if (field === 'bedrooms' || field === 'levels') draft[field] = count;
    else draft = editCount(draft, field, count);
  }
  return withRecommendation(draft);
}

export function kitFor(draft: ScopeDraft): Kit {
  return draft.cameraCoverage === 'none' ? 'ai' : 'camera';
}

export function selectKit<T extends ScopeDraft>(draft: T, kit: Kit): T {
  if (kitFor(draft) === kit) return draft;
  if (kit === 'camera') {
    const settings = draft.previousCamera ?? {cameraCoverage: 'entry', cameraZones: defaultCameraZones};
    return {...draft, ...settings, planMode: draft.planMode === 'undecided' ? 'guided' : draft.planMode, previousCamera: undefined};
  }
  return {
    ...draft, cameraCoverage: 'none', cameraZones: 0,
    previousCamera: {cameraCoverage: draft.cameraCoverage, cameraZones: draft.cameraZones},
  };
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
}

function recommendationFor(draft: ScopeDraft) {
  const bedroomCount = clamp(draft.bedrooms, 0, 30);
  const levelCount = clamp(draft.levels, 1, 8);
  const roomOffset: Record<Exclude<HomeType, ''>, number> = {
    apartment: 3,
    townhouse: 4,
    'single-family': 5,
    other: 4,
  };
  const homeType = draft.homeType || 'single-family';
  const rooms = clamp(bedroomCount + roomOffset[homeType] + Math.max(0, levelCount - 1), 3, 80);
  const windows = clamp(
    homeType === 'apartment'
      ? bedroomCount * 2 + 3
      : bedroomCount * 3 + rooms,
    2,
    180,
  );
  const guided = draft.planMode !== 'selected';
  const hasGoal = (goal: GoalId) => guided || draft.goals.includes(goal);

  return {
    rooms,
    exteriorDoors: defaultDoorSensors,
    windows,
    smartLights: hasGoal('lighting') ? rooms * 2 : rooms,
    thermostats: hasGoal('comfort') ? levelCount : 1,
    doorbells: 1,
    presenceZones: hasGoal('presence') || hasGoal('lighting') || hasGoal('comfort')
      ? Math.max(3, rooms - 1)
      : Math.max(2, bedroomCount),
  };
}

export function withRecommendation<T extends ScopeDraft>(draft: T): T {
  return {...draft, ...recommendationFor(draft), ...draft.edits};
}

export function resetCounts<T extends ScopeDraft>(draft: T): T {
  const reset = withRecommendation({...draft, edits: {}});
  return kitFor(draft) === 'camera'
    ? {...reset, cameraCoverage: 'entry', cameraZones: defaultCameraZones}
    : reset;
}

// Older version-two drafts stored final numbers but no record of manual edits.
export function inferEdits(draft: ScopeDraft) {
  const suggested = recommendationFor(draft);
  const edits: Partial<ScopeCounts> = {};
  for (const key of Object.keys(suggested) as ScopeKey[]) {
    if (draft[key] !== suggested[key]) edits[key] = draft[key];
  }
  return edits;
}

export function editCount<T extends ScopeDraft>(draft: T, key: ScopeKey | 'cameraZones', value: number): T {
  if (key === 'cameraZones') return {...draft, cameraCoverage: 'custom', cameraZones: value};
  return {...draft, [key]: value, edits: {...draft.edits, [key]: value}};
}

// A partial map should never erase the other category or downgrade the kit.
export function applyMapCounts<T extends ScopeDraft>(draft: T, cameras: number, presence: number): T {
  const next = cameras ? editCount(selectKit(draft, 'camera'), 'cameraZones', cameras) : draft;
  return presence ? editCount(next, 'presenceZones', presence) : next;
}

export function summarize(draft: ScopeDraft) {
  const kit = kitFor(draft);
  const {name: packageName, price: estimatedPrice} = kits[kit];
  const cameraZones = kit === 'camera' ? draft.cameraZones : 0;
  const rows: Array<[string, number]> = [
    ['Local server', 1],
    ['Door sensors', draft.exteriorDoors],
    ['Window sensors', draft.windows],
    ['Smart lights or zones', draft.smartLights],
    ['Presence zones', draft.presenceZones],
    ['Thermostats', draft.thermostats],
    ['Doorbells', draft.doorbells],
    ['Camera zones', cameraZones],
  ];
  const plannedDevices = rows.reduce((sum, [, count]) => sum + count, 0);
  const effectiveGoals = draft.planMode === 'guided' ? coreGoals : draft.goals;
  const {rooms: _rooms, ...devices} = inferEdits(draft);
  const countsChanged = Object.keys(devices).length > 0 || (kit === 'camera' && cameraZones !== defaultCameraZones);
  return {kit, cameraZones, packageName, estimatedPrice, rows, plannedDevices, effectiveGoals, countsChanged};
}
