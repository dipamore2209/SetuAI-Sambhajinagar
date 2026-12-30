import L from 'leaflet';

export type GapType =
  | 'missing_ramp'
  | 'inaccessible_stop'
  | 'broken_footpath'
  | 'missing_tactile';

export type CommunityIssueType =
  | 'Missing Ramp'
  | 'Broken Footpath'
  | 'Inaccessible Bus Stop'
  | 'Non-Functional Lift'
  | 'Unsafe Crossing';

export type AccessibilityGap = {
  id: string;
  type: GapType;
  title: string;
  location: string;
  coords: [number, number];
  severity: 'High' | 'Medium' | 'Low';
  description: string;
  dataSource: 'Illustrative Demo Data';
};

export type EmergencyFacility = {
  id: string;
  name: string;
  category: 'Hospital' | 'Emergency Gate' | 'Police Aid' | 'Fire & Rescue';
  coords: [number, number];
  note: string;
  dataSource: 'Illustrative Demo Data';
};

export type CommunityReport = {
  id: string;
  issueType: CommunityIssueType;
  location: string;
  coords: [number, number];
  description: string;
  createdAt: string;
  verified: false;
};

export const GAP_META: Record<GapType, { label: string; color: string; short: string }> = {
  missing_ramp: { label: 'Missing Ramp', color: '#dc2626', short: 'R' },
  inaccessible_stop: { label: 'Inaccessible Bus Stop', color: '#ea580c', short: 'B' },
  broken_footpath: { label: 'Broken Footpath', color: '#7c3aed', short: 'F' },
  missing_tactile: { label: 'Missing Tactile Path', color: '#0284c7', short: 'T' },
};

export const COMMUNITY_ISSUE_TYPES: CommunityIssueType[] = [
  'Missing Ramp',
  'Broken Footpath',
  'Inaccessible Bus Stop',
  'Non-Functional Lift',
  'Unsafe Crossing',
];

export const SEEDED_GAPS: AccessibilityGap[] = [
  {
    id: 'gap-1',
    type: 'missing_ramp',
    title: 'Missing curb ramp at junction',
    location: 'Kranti Chowk',
    coords: [19.8732, 75.3346],
    severity: 'High',
    description:
      'High curb edge without a sloped ramp forces wheelchair users onto the main carriageway.',
    dataSource: 'Illustrative Demo Data',
  },
  {
    id: 'gap-2',
    type: 'inaccessible_stop',
    title: 'Elevated boarding platform',
    location: 'Cidco Bus Stand',
    coords: [19.8768, 75.3578],
    severity: 'High',
    description:
      'Steep step-up boarding area with no designated low-floor bay or seating shelter.',
    dataSource: 'Illustrative Demo Data',
  },
  {
    id: 'gap-3',
    type: 'broken_footpath',
    title: 'Uneven & cracked footpath',
    location: 'MIT College',
    coords: [19.8794, 75.3402],
    severity: 'Medium',
    description:
      'Missing paving slabs and utility blockages reduce clear walking width along the approach road.',
    dataSource: 'Illustrative Demo Data',
  },
  {
    id: 'gap-4',
    type: 'missing_tactile',
    title: 'No tactile paving guidance',
    location: 'Aurangabad Railway Station',
    coords: [19.8788, 75.3212],
    severity: 'Medium',
    description:
      'Pedestrian crossing lacks tactile warning tiles and audible signal cues for visually impaired commuters.',
    dataSource: 'Illustrative Demo Data',
  },
  {
    id: 'gap-5',
    type: 'broken_footpath',
    title: 'Narrow pedestrian shoulder',
    location: 'Bibi Ka Maqbara',
    coords: [19.8978, 75.3248],
    severity: 'Low',
    description:
      'Irregular kerb height near the main approach creates a minor tripping hazard for elderly travelers.',
    dataSource: 'Illustrative Demo Data',
  },
];

export const EMERGENCY_FACILITIES: EmergencyFacility[] = [
  {
    id: 'em-1',
    name: 'Government Medical College',
    category: 'Hospital',
    coords: [19.8769, 75.3434],
    note: 'Major public hospital marker. Informational only — not live bed or wait-time data.',
    dataSource: 'Illustrative Demo Data',
  },
  {
    id: 'em-2',
    name: 'Station Area First-Aid Post',
    category: 'Emergency Gate',
    coords: [19.8752, 75.3204],
    note: 'Illustrative assistance landmark near transit interchange.',
    dataSource: 'Illustrative Demo Data',
  },
  {
    id: 'em-3',
    name: 'Kranti Chowk Police Aid Point',
    category: 'Police Aid',
    coords: [19.8705, 75.3375],
    note: 'Illustrative public safety marker along central corridor.',
    dataSource: 'Illustrative Demo Data',
  },
  {
    id: 'em-4',
    name: 'Cidco Fire & Rescue Landmark',
    category: 'Fire & Rescue',
    coords: [19.8742, 75.3622],
    note: 'Illustrative emergency facility marker. Always dial official local emergency numbers for dispatch.',
    dataSource: 'Illustrative Demo Data',
  },
];

export function makeGapIcon(type: GapType) {
  const meta = GAP_META[type];
  return L.divIcon({
    className: 'setuai-div-icon',
    html: `<span style="display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:${meta.color};color:#fff;font:800 12px Manrope,sans-serif;border:2.5px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,.28);">${meta.short}</span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

export function makeCommunityIcon() {
  return L.divIcon({
    className: 'setuai-div-icon',
    html: `<span style="display:grid;place-items:center;width:28px;height:28px;border-radius:8px;background:#b45309;color:#fff;font:800 12px Manrope,sans-serif;border:2px dashed #fef3c7;box-shadow:0 3px 10px rgba(0,0,0,.28);">C</span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

export function makeEmergencyIcon() {
  return L.divIcon({
    className: 'setuai-div-icon',
    html: `<span style="display:grid;place-items:center;width:30px;height:30px;border-radius:9px;background:#be123c;color:#fff;font:900 16px Manrope,sans-serif;border:2.5px solid #fff;box-shadow:0 3px 12px rgba(190,18,60,.4);">+</span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -15],
  });
}
