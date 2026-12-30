import { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, Popup, useMap } from 'react-leaflet';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from 'chart.js';
import {
  Accessibility,
  AlertTriangle,
  ArrowRight,
  AudioLines,
  Bike,
  Bot,
  Bus,
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Ear,
  Eye,
  Flag,
  Footprints,
  Heart,
  Hospital,
  MapPin,
  Menu,
  Mic,
  Navigation,
  Route as RouteIcon,
  Send,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  TrafficCone,
  Trash2,
  UserCheck,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import {
  COMMUNITY_ISSUE_TYPES,
  EMERGENCY_FACILITIES,
  GAP_META,
  SEEDED_GAPS,
  makeCommunityIcon,
  makeEmergencyIcon,
  makeGapIcon,
  type CommunityIssueType,
  type CommunityReport,
  type GapType,
} from './uspData';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

type TransportMode = 'Walking' | 'Bike' | 'Car' | 'Bus';
type RoutePriority =
  | 'Fastest Route'
  | 'Shortest Route'
  | 'Minimum Cost'
  | 'Least Traffic'
  | 'Most Accessible';
type AccessOption =
  | 'Wheelchair Assistance'
  | 'Blind / Visual Assistance'
  | 'Deaf / Hearing Assistance'
  | 'Elderly Assistance'
  | 'No Special Assistance';
type MetricView = 'all' | 'eta' | 'distance' | 'fare' | 'walk' | 'traffic' | 'access';

type Route = {
  name: string;
  eta: number;
  distanceKm: number;
  fare: number;
  walk: number;
  traffic: number;
  gap: number;
  accessScore: number;
  color: string;
  points: [number, number][];
  note: string;
  suitable: boolean;
  suitabilityReason: string;
  features: {
    wheelchair: boolean;
    tactileAudio: boolean;
    visualAlerts: boolean;
    lowEffort: boolean;
  };
};

const places = [
  'MIT College',
  'Aurangabad Railway Station',
  'Bibi Ka Maqbara',
  'Government Medical College',
  'Kranti Chowk',
  'Cidco Bus Stand',
  'Dr. Babasaheb Ambedkar Marathwada University',
  'Prozone Mall',
];

const coords: Record<string, [number, number]> = {
  'MIT College': [19.8762, 75.3433],
  'Aurangabad Railway Station': [19.8767, 75.3188],
  'Bibi Ka Maqbara': [19.9022, 75.3208],
  'Government Medical College': [19.8769, 75.3434],
  'Kranti Chowk': [19.8718, 75.3352],
  'Cidco Bus Stand': [19.8755, 75.3605],
  'Dr. Babasaheb Ambedkar Marathwada University': [19.9012, 75.3215],
  'Prozone Mall': [19.876, 75.361],
};

const TRANSPORT_MODES: { id: TransportMode; label: string; desc: string; icon: typeof Bus }[] = [
  { id: 'Walking', label: 'Walking', desc: 'Footpaths & crossings', icon: Footprints },
  { id: 'Bike', label: 'Bike', desc: 'Quick two-wheeler', icon: Bike },
  { id: 'Car', label: 'Car', desc: 'Direct door-to-door', icon: Car },
  { id: 'Bus', label: 'Bus', desc: 'Low-cost public transit', icon: Bus },
];

const ROUTE_PRIORITIES: { id: RoutePriority; label: string; desc: string; icon: typeof Zap }[] = [
  { id: 'Fastest Route', label: 'Fastest Route', desc: 'Min travel time', icon: Zap },
  { id: 'Shortest Route', label: 'Shortest Route', desc: 'Min total distance', icon: RouteIcon },
  { id: 'Minimum Cost', label: 'Minimum Cost', desc: 'Lowest fare', icon: Wallet },
  { id: 'Least Traffic', label: 'Least Traffic', desc: 'Min congestion', icon: TrafficCone },
  { id: 'Most Accessible', label: 'Most Accessible', desc: 'Highest access score', icon: Accessibility },
];

const ACCESS_OPTIONS: { id: AccessOption; label: string; desc: string; icon: typeof Accessibility }[] = [
  { id: 'Wheelchair Assistance', label: 'Wheelchair Assistance', desc: 'Step-free & ramps', icon: Accessibility },
  { id: 'Blind / Visual Assistance', label: 'Blind / Visual Assistance', desc: 'Tactile & audio cues', icon: Eye },
  { id: 'Deaf / Hearing Assistance', label: 'Deaf / Hearing Assistance', desc: 'Visual alerts & displays', icon: Ear },
  { id: 'Elderly Assistance', label: 'Elderly Assistance', desc: 'Short walks & seating', icon: UserCheck },
  { id: 'No Special Assistance', label: 'No Special Assistance', desc: 'Standard routing', icon: CheckCircle2 },
];

function SetuLogo({ size = 40 }: { size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      width={size}
      height={size}
      className="setuai-logo"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sai-grad" x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#142D4E" />
          <stop offset="48%" stopColor="#2878F0" />
          <stop offset="100%" stopColor="#00BFA6" />
        </linearGradient>
        <linearGradient id="sai-glow" x1="20" y1="18" x2="44" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#43D9E8" />
          <stop offset="100%" stopColor="#FFFFFF" />
        </linearGradient>
      </defs>
      <path
        d="M32 4C19.85 4 10 13.85 10 26C10 41.2 27.6 56.6 30.8 59.3C31.5 59.9 32.5 59.9 33.2 59.3C36.4 56.6 54 41.2 54 26C54 13.85 44.15 4 32 4Z"
        fill="url(#sai-grad)"
      />
      <path
        d="M21 37C24 27 31 30 35 20C36.8 15.8 40 16.5 42 18.5"
        stroke="url(#sai-glow)"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <path
        d="M25 40C31 36 37 32 43 29"
        stroke="#A5F3FC"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="2.5 3.5"
        opacity="0.9"
      />
      <circle cx="21" cy="37" r="3.4" fill="#FFFFFF" />
      <circle cx="32.5" cy="24.5" r="3.8" fill="#43D9E8" stroke="#FFFFFF" strokeWidth="1.6" />
      <circle cx="42.5" cy="18.5" r="3.2" fill="#FFFFFF" />
      <circle cx="43" cy="29" r="2.6" fill="#00BFA6" stroke="#FFFFFF" strokeWidth="1.2" />
    </svg>
  );
}

function haversineKm(a: [number, number], b: [number, number]): number {
  const R = 6371;
  const dLat = ((b[0] - a[0]) * Math.PI) / 180;
  const dLon = ((b[1] - a[1]) * Math.PI) / 180;
  const lat1 = (a[0] * Math.PI) / 180;
  const lat2 = (b[0] * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  const d = 2 * R * Math.asin(Math.sqrt(h));
  return Math.max(1.2, Number(d.toFixed(2)));
}

function evaluateSuitability(
  features: Route['features'],
  walk: number,
  transportMode: TransportMode,
  needs: AccessOption[],
): { suitable: boolean; reason: string; accessPenalty: number } {
  const active = needs.filter(n => n !== 'No Special Assistance');
  if (active.length === 0) {
    return {
      suitable: true,
      reason: `Standard ${transportMode.toLowerCase()} corridor with no special assistance restrictions.`,
      accessPenalty: 0,
    };
  }

  const issues: string[] = [];
  const pros: string[] = [];
  let penalty = 0;

  if (active.includes('Wheelchair Assistance')) {
    if (transportMode === 'Bike') {
      issues.push('Bike travel is unsuitable for wheelchair users');
      penalty += 38;
    } else if (!features.wheelchair || walk > 500) {
      issues.push('longer curb-walk or unverified ramp gaps');
      penalty += 24;
    } else {
      pros.push('step-free ramps & short transfer');
    }
  }

  if (active.includes('Blind / Visual Assistance')) {
    if (transportMode === 'Bike') {
      issues.push('self-riding a bike is unsafe with visual impairment');
      penalty += 40;
    } else if (!features.tactileAudio) {
      issues.push('limited tactile paving & audio stop cues');
      penalty += 20;
    } else {
      pros.push('tactile guidance & audio announcements');
    }
  }

  if (active.includes('Deaf / Hearing Assistance')) {
    if (!features.visualAlerts) {
      issues.push('fewer visual signboards & digital displays');
      penalty += 15;
    } else {
      pros.push('clear visual signage & route displays');
    }
  }

  if (active.includes('Elderly Assistance')) {
    if (transportMode === 'Bike') {
      issues.push('two-wheeler balance may strain elderly riders');
      penalty += 28;
    } else if (!features.lowEffort || walk > 550) {
      issues.push(`higher walking effort (${walk} m)`);
      penalty += 20;
    } else {
      pros.push('minimal walking & shaded rest stops');
    }
  }

  if (issues.length === 0) {
    return {
      suitable: true,
      reason: `Suitable: ${pros.join(', ')}.`,
      accessPenalty: 0,
    };
  }
  return {
    suitable: false,
    reason: `Limited suitability: ${issues.join('; ')}.`,
    accessPenalty: penalty,
  };
}

function makeRoutes(
  source: string,
  destination: string,
  transportMode: TransportMode,
  goal: string,
  maxCost: number,
  needs: AccessOption[],
): Route[] {
  const a = coords[source] || coords['MIT College'];
  const b = coords[destination] || coords['Bibi Ka Maqbara'];
  const km = haversineKm(a, b);
  const mid = (dx: number, dy: number, k: number): [number, number] => [
    a[0] + (b[0] - a[0]) * k + dx,
    a[1] + (b[1] - a[1]) * k + dy,
  ];

  const modeCfg: Record<TransportMode, { speedKmh: number; farePerKm: number; baseFare: number; baseWalk: number; baseTraffic: number }> = {
    Walking: { speedKmh: 4.5, farePerKm: 0, baseFare: 0, baseWalk: Math.round(km * 1000), baseTraffic: 12 },
    Bike: { speedKmh: 24, farePerKm: 6, baseFare: 10, baseWalk: 90, baseTraffic: 32 },
    Car: { speedKmh: 30, farePerKm: 18, baseFare: 35, baseWalk: 60, baseTraffic: 54 },
    Bus: { speedKmh: 16, farePerKm: 5, baseFare: 10, baseWalk: 320, baseTraffic: 40 },
  };

  const cfg = modeCfg[transportMode];
  const rawEta = Math.max(6, Math.round((km / cfg.speedKmh) * 60));
  const rawFare = transportMode === 'Walking' ? 0 : Math.round(cfg.baseFare + km * cfg.farePerKm);

  const templates: {
    name: string;
    color: string;
    points: [number, number][];
    etaMult: number;
    distMult: number;
    fareMult: number;
    walkMult: number;
    trafficOffset: number;
    baseGap: number;
    note: string;
    features: Route['features'];
  }[] = [
    {
      name: `Accessible ${transportMode}`,
      color: '#00BFA6',
      points: [a, mid(0.0022, 0.0018, 0.45), b],
      etaMult: 1.08,
      distMult: 1.06,
      fareMult: 1.0,
      walkMult: transportMode === 'Walking' ? 0.95 : 0.72,
      trafficOffset: -2,
      baseGap: 14,
      note: 'Prioritizes barrier-free crossings, lighting, and smoother transfers.',
      features: { wheelchair: true, tactileAudio: true, visualAlerts: true, lowEffort: true },
    },
    {
      name: `Fast ${transportMode}`,
      color: '#2878F0',
      points: [a, mid(-0.0025, 0.0022, 0.5), b],
      etaMult: 0.82,
      distMult: 0.88,
      fareMult: 1.18,
      walkMult: transportMode === 'Walking' ? 1.0 : 1.18,
      trafficOffset: 16,
      baseGap: 36,
      note: 'Shortest direct corridor via main arterial roads.',
      features: { wheelchair: false, tactileAudio: true, visualAlerts: true, lowEffort: false },
    },
    {
      name: transportMode === 'Walking' ? 'Scenic Walkway' : `Budget ${transportMode}`,
      color: '#7C3AED',
      points: [a, mid(0.0026, -0.0024, 0.55), b],
      etaMult: 1.26,
      distMult: 1.24,
      fareMult: 0.65,
      walkMult: transportMode === 'Walking' ? 1.12 : 1.55,
      trafficOffset: -16,
      baseGap: 52,
      note: 'Lower-cost, calmer backroad route with fewer upgrades.',
      features: { wheelchair: false, tactileAudio: false, visualAlerts: false, lowEffort: false },
    },
  ];

  const built = templates.map(tpl => {
    const distanceKm = Number(Math.max(0.4, km * tpl.distMult).toFixed(1));
    const eta = Math.max(5, Math.round(rawEta * tpl.etaMult));
    const computedFare = transportMode === 'Walking' ? 0 : Math.max(5, Math.round(rawFare * tpl.fareMult));
    const fare = maxCost > 0 && transportMode !== 'Walking' ? Math.min(computedFare, Math.max(computedFare, maxCost) === computedFare ? computedFare : computedFare) : computedFare;
    const walk = Math.max(40, Math.round(cfg.baseWalk * tpl.walkMult));
    const traffic = Math.min(95, Math.max(6, Math.round(cfg.baseTraffic + tpl.trafficOffset)));
    const suit = evaluateSuitability(tpl.features, walk, transportMode, needs);
    const gap = Math.min(95, Math.max(8, tpl.baseGap + suit.accessPenalty));
    const accessScore = Math.max(5, 100 - gap);

    return {
      name: tpl.name,
      eta,
      distanceKm,
      fare,
      walk,
      traffic,
      gap,
      accessScore,
      color: tpl.color,
      points: tpl.points,
      note: tpl.note,
      suitable: suit.suitable,
      suitabilityReason: suit.reason,
      features: tpl.features,
    };
  });

  if (goal === 'Fastest Route') {
    built.sort((x, y) => x.eta - y.eta);
  } else if (goal === 'Shortest Route') {
    built.sort((x, y) => x.distanceKm - y.distanceKm);
  } else if (goal === 'Minimum Cost') {
    built.sort((x, y) => x.fare - y.fare || x.eta - y.eta);
  } else if (goal === 'Least Traffic') {
    built.sort((x, y) => x.traffic - y.traffic);
  } else {
    built.sort((x, y) => y.accessScore - x.accessScore);
  }

  return built;
}

function MapUpdater({
  routes,
  focusPoint,
}: {
  routes: Route[];
  focusPoint: { coords: [number, number]; seq: number } | null;
}) {
  const map = useMap();
  useEffect(() => {
    const pts = routes.flatMap(r => r.points);
    if (pts.length >= 2) {
      map.fitBounds(pts, { padding: [36, 36], maxZoom: 15 });
    }
  }, [map, routes]);
  useEffect(() => {
    if (focusPoint) {
      map.setView(focusPoint.coords, 15, { animate: true });
    }
  }, [map, focusPoint]);
  return null;
}

const COMMUNITY_STORAGE_KEY = 'setuai-community-reports';

function loadCommunityReports(): CommunityReport[] {
  try {
    const raw = localStorage.getItem(COMMUNITY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

type MapLayerFilter = 'all' | GapType | 'community' | 'emergency';

const translations: Record<'en' | 'hi' | 'mr', Record<string, string>> = {
  en: {
    title: 'Move Smarter. Travel Without Barriers.',
    sub: 'Your intelligent travel companion for faster, affordable and more accessible journeys.',
    find: 'Find best route',
    assistant: 'AI travel assistant',
    source: 'Starting point',
    destination: 'Destination',
    cost: 'Max budget (₹)',
    routes: 'Your route options',
    gaps: 'Accessibility gaps identified',
    send: 'Send',
    placeholder: 'e.g. From Station to MIT College by bus, wheelchair...',
  },
  hi: {
    title: 'बिना बाधा के सफ़र करें।',
    sub: 'बेहतर मार्ग। समावेशी यात्रा।',
    find: 'सबसे अच्छा मार्ग खोजें',
    assistant: 'AI यात्रा सहायक',
    source: 'शुरुआती स्थान',
    destination: 'गंतव्य',
    cost: 'अधिकतम बजट (₹)',
    routes: 'आपके मार्ग विकल्प',
    gaps: 'पहुँच संबंधी कमियाँ',
    send: 'भेजें',
    placeholder: 'जैसे: स्टेशन से MIT कॉलेज बस से, व्हीलचेयर सहायता...',
  },
  mr: {
    title: 'अडथळ्यांशिवाय प्रवास करा.',
    sub: 'स्मार्ट मार्ग. सर्वसमावेशक प्रवास.',
    find: 'सर्वोत्तम मार्ग शोधा',
    assistant: 'AI प्रवास सहाय्यक',
    source: 'सुरुवातीचे ठिकाण',
    destination: 'गंतव्य',
    cost: 'कमाल बजेट (₹)',
    routes: 'तुमचे मार्ग पर्याय',
    gaps: 'प्रवेशयोग्यतेतील त्रुटी',
    send: 'पाठवा',
    placeholder: 'उदा: स्टेशनवरून MIT कॉलेज बसने, व्हीलचेअर सहाय्य...',
  },
};

export default function App() {
  const [lang, setLang] = useState<'en' | 'hi' | 'mr'>('en');
  const [source, setSource] = useState('MIT College');
  const [destination, setDestination] = useState('Bibi Ka Maqbara');
  const [cost, setCost] = useState(30);
  const [transportMode, setTransportMode] = useState<TransportMode>('Bus');
  const [accessNeeds, setAccessNeeds] = useState<AccessOption[]>(['Wheelchair Assistance']);
  const [goal, setGoal] = useState<RoutePriority>('Most Accessible');
  const [routes, setRoutes] = useState<Route[]>(() =>
    makeRoutes('MIT College', 'Bibi Ka Maqbara', 'Bus', 'Most Accessible', 30, ['Wheelchair Assistance']),
  );
  const [selected, setSelected] = useState(0);
  const [recommendedIdx, setRecommendedIdx] = useState(0);
  const [layerFilter, setLayerFilter] = useState<MapLayerFilter>('all');
  const [focusPoint, setFocusPoint] = useState<{ coords: [number, number]; seq: number } | null>(null);
  const [communityReports, setCommunityReports] = useState<CommunityReport[]>(() => loadCommunityReports());
  const [reportIssueType, setReportIssueType] = useState<CommunityIssueType>('Missing Ramp');
  const [reportLocation, setReportLocation] = useState<string>('MIT College');
  const [reportDescription, setReportDescription] = useState('');
  const [metricView, setMetricView] = useState<MetricView>('all');
  const [activeTripLabel, setActiveTripLabel] = useState(
    'MIT College → Bibi Ka Maqbara · Bus · Most Accessible · Wheelchair Assistance',
  );
  const [chat, setChat] = useState('');
  const [messages, setMessages] = useState<{ role: string; text: string; mode?: string }[]>([
    {
      role: 'ai',
      text: 'Namaste! Tell me your start, destination, transport mode (Walking, Bike, Car, Bus), budget, or accessibility needs. I will sync the map, route cards, and analytics graph.',
    },
  ]);
  const [busy, setBusy] = useState(false);
  const [drawer, setDrawer] = useState('');
  const [dock, setDock] = useState(true);
  const [feedback, setFeedback] = useState(5);
  const [notice, setNotice] = useState('');

  const t = translations[lang];

  function toggleAccessNeed(option: AccessOption) {
    let next: AccessOption[];
    if (option === 'No Special Assistance') {
      next = ['No Special Assistance'];
    } else {
      const withoutNone = accessNeeds.filter(x => x !== 'No Special Assistance');
      if (withoutNone.includes(option)) {
        const removed = withoutNone.filter(x => x !== option);
        next = removed.length > 0 ? removed : ['No Special Assistance'];
      } else {
        next = [...withoutNone, option];
      }
    }
    setAccessNeeds(next);
    applyRoutes(source, destination, transportMode, goal, cost, next, 'Accessibility preferences updated — routes & graph synced.');
  }

  function selectTransportMode(mode: TransportMode) {
    setTransportMode(mode);
    applyRoutes(source, destination, mode, goal, cost, accessNeeds, `Switched to ${mode} — map, cards & graph updated.`);
  }

  function applyRoutes(
    nextSource: string,
    nextDestination: string,
    nextMode: TransportMode,
    nextGoal: string,
    nextCost: number,
    nextNeeds: AccessOption[],
    toastMsg?: string,
  ) {
    const calculated = makeRoutes(nextSource, nextDestination, nextMode, nextGoal, nextCost, nextNeeds);
    setRoutes(calculated);
    setSelected(0);
    setRecommendedIdx(0);
    setActiveTripLabel(
      `${nextSource} → ${nextDestination} · ${nextMode} · ${nextGoal} · ${nextNeeds.join(', ')}`,
    );
    if (toastMsg) setNotice(toastMsg);
  }

  function calculate(
    nextSource = source,
    nextDestination = destination,
    nextMode = transportMode,
    nextCost = cost,
    nextGoal = goal,
    nextNeeds = accessNeeds,
    fromChatbot = false,
  ) {
    setBusy(true);
    setTimeout(() => {
      applyRoutes(
        nextSource,
        nextDestination,
        nextMode,
        nextGoal,
        nextCost,
        nextNeeds,
        fromChatbot
          ? 'AI command applied — map, 3 route cards, and statistics graph updated.'
          : '3 route alternatives calculated — map, cards, and graph synced.',
      );
      setBusy(false);
    }, 280);
  }

  async function ask() {
    if (!chat.trim()) return;
    const q = chat;
    setChat('');
    setMessages(m => [...m, { role: 'user', text: q }]);
    setBusy(true);
    try {
      const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
      const r = await fetch(`${API_BASE}/api/parse-trip`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: q,
          currentState: {
            source,
            destination,
            transportMode,
            priority: goal,
            maxCost: cost,
            accessibilityNeeds: accessNeeds,
            language: lang,
          },
        }),
      });
      if (!r.ok) throw new Error('API unavailable');
      const p = await r.json();

      const nextSource = p.source
        ? places.find(x => x.toLowerCase() === String(p.source).toLowerCase()) || p.source
        : source;
      const nextDestination = p.destination
        ? places.find(x => x.toLowerCase() === String(p.destination).toLowerCase()) || p.destination
        : destination;
      const validModes: TransportMode[] = ['Walking', 'Bike', 'Car', 'Bus'];
      const nextMode: TransportMode = validModes.includes(p.transportMode) ? p.transportMode : transportMode;
      const validPriorities: RoutePriority[] = ROUTE_PRIORITIES.map(pr => pr.id);
      const nextGoal: RoutePriority = validPriorities.includes(p.priority) ? p.priority : goal;
      const nextCost = typeof p.maxCost === 'number' && Number.isFinite(p.maxCost) ? p.maxCost : cost;

      const validNeeds: AccessOption[] = ACCESS_OPTIONS.map(o => o.id);
      const parsedNeeds = Array.isArray(p.accessibilityNeeds)
        ? (p.accessibilityNeeds.filter((n: string) => validNeeds.includes(n as AccessOption)) as AccessOption[])
        : [];
      const nextNeeds: AccessOption[] = parsedNeeds.length > 0 ? parsedNeeds : accessNeeds;

      setSource(nextSource);
      setDestination(nextDestination);
      setTransportMode(nextMode);
      setGoal(nextGoal);
      setCost(nextCost);
      setAccessNeeds(nextNeeds);
      if (p.language && ['en', 'hi', 'mr'].includes(p.language)) setLang(p.language);

      setMessages(m => [
        ...m,
        {
          role: 'ai',
          text: `${p.explanation} Map, route cards, and statistics graph have been synchronized.`,
          mode: p.mode,
        },
      ]);
      calculate(nextSource, nextDestination, nextMode, nextCost, nextGoal, nextNeeds, true);
    } catch {
      setMessages(m => [
        ...m,
        {
          role: 'ai',
          text: 'I could not reach the AI service. Try a local request such as "From Station to MIT College by bus with wheelchair assistance under ₹30".',
        },
      ]);
      setBusy(false);
    }
  }

  function mic() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setNotice('Speech recognition is not supported in this browser.');
      return;
    }
    const rec = new SR();
    rec.lang = lang === 'mr' ? 'mr-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
    rec.onresult = (e: any) => setChat(e.results[0][0].transcript);
    rec.start();
  }

  function speak(text: string) {
    if ('speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang === 'mr' ? 'mr-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
      speechSynthesis.speak(u);
    }
  }

  const chartData = useMemo(() => {
    if (metricView === 'all') {
      const maxEta = Math.max(1, ...routes.map(r => r.eta));
      const maxFare = Math.max(1, ...routes.map(r => r.fare));
      const maxWalk = Math.max(1, ...routes.map(r => r.walk));
      return {
        labels: ['Travel Time', 'Cost', 'Walk Distance', 'Congestion', 'Accessibility'],
        datasets: routes.map(r => ({
          label: r.name,
          data: [
            Math.round((r.eta / maxEta) * 100),
            maxFare === 0 ? 0 : Math.round((r.fare / maxFare) * 100),
            Math.round((r.walk / maxWalk) * 100),
            r.traffic,
            r.accessScore,
          ],
          raw: [`${r.eta} min`, `₹${r.fare}`, `${r.walk} m`, `${r.traffic}%`, `${r.accessScore}/100`],
          backgroundColor: r.color,
          borderRadius: 6,
          barPercentage: 0.78,
          categoryPercentage: 0.7,
        })),
      };
    }

    const metricMeta: Record<Exclude<MetricView, 'all'>, { label: string; get: (r: Route) => number; unit: string }> = {
      eta: { label: 'Travel Time (min)', get: r => r.eta, unit: ' min' },
      distance: { label: 'Total Distance (km)', get: r => r.distanceKm, unit: ' km' },
      fare: { label: 'Estimated Cost (₹)', get: r => r.fare, unit: ' ₹' },
      walk: { label: 'Walking Distance (m)', get: r => r.walk, unit: ' m' },
      traffic: { label: 'Congestion (%)', get: r => r.traffic, unit: '%' },
      access: { label: 'Accessibility Score (0–100)', get: r => r.accessScore, unit: '/100' },
    };
    const m = metricMeta[metricView];
    return {
      labels: routes.map(r => r.name),
      datasets: [
        {
          label: m.label,
          data: routes.map(m.get),
          raw: routes.map(r => `${m.get(r)}${m.unit}`),
          backgroundColor: routes.map(r => r.color),
          borderRadius: 8,
          maxBarThickness: 64,
        },
      ],
    };
  }, [routes, metricView]);

  const chartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 350 },
      plugins: {
        legend: {
          position: 'bottom' as const,
          labels: { usePointStyle: true, boxWidth: 10, padding: 14, font: { size: 11 } },
        },
        tooltip: {
          callbacks: {
            label: (ctx: any) => {
              const rawVal = ctx.dataset.raw?.[ctx.dataIndex];
              if (metricView === 'all' && rawVal) {
                return `${ctx.dataset.label}: ${rawVal} (relative ${ctx.parsed.y}/100)`;
              }
              return `${ctx.dataset.label}: ${rawVal ?? ctx.parsed.y}`;
            },
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          max: metricView === 'all' || metricView === 'traffic' || metricView === 'access' ? 100 : undefined,
          grid: { color: '#edf2f4' },
          title: {
            display: true,
            text:
              metricView === 'all'
                ? 'Relative comparison (hover for exact values)'
                : metricView === 'eta'
                  ? 'Minutes'
                  : metricView === 'distance'
                    ? 'Kilometers (km)'
                    : metricView === 'fare'
                      ? 'Rupees (₹)'
                      : metricView === 'walk'
                        ? 'Meters'
                        : metricView === 'traffic'
                          ? 'Congestion %'
                          : 'Score (higher is better)',
          },
        },
        x: { grid: { display: false } },
      },
    }),
    [metricView],
  );

  function focusOnMap(coordsTarget: [number, number], label?: string) {
    setFocusPoint(prev => ({ coords: coordsTarget, seq: (prev?.seq ?? 0) + 1 }));
    document.getElementById('live-map-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (label) setNotice(`Focused map on ${label}.`);
  }

  function submitCommunityReport() {
    const trimmed = reportDescription.trim();
    if (!trimmed) {
      setNotice('Please describe the accessibility issue before submitting.');
      return;
    }
    const base = coords[reportLocation] || coords['MIT College'];
    const jitterLat = (communityReports.length % 3) * 0.0007 - 0.0007;
    const jitterLng = ((communityReports.length + 1) % 3) * 0.0007 - 0.0007;
    const newReport: CommunityReport = {
      id: `cr-${Date.now()}`,
      issueType: reportIssueType,
      location: reportLocation,
      coords: [Number((base[0] + jitterLat).toFixed(5)), Number((base[1] + jitterLng).toFixed(5))],
      description: trimmed,
      createdAt: new Date().toISOString(),
      verified: false,
    };
    const next = [newReport, ...communityReports];
    setCommunityReports(next);
    try {
      localStorage.setItem(COMMUNITY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors in restricted browsing modes
    }
    setReportDescription('');
    setDrawer('');
    setLayerFilter('all');
    focusOnMap(newReport.coords);
    setNotice(`Community report added near ${reportLocation} (saved locally, unverified).`);
  }

  function deleteCommunityReport(id: string) {
    const next = communityReports.filter(r => r.id !== id);
    setCommunityReports(next);
    try {
      localStorage.setItem(COMMUNITY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
    setNotice('Community report removed from this device.');
  }

  const gapIcons = useMemo(
    () => ({
      missing_ramp: makeGapIcon('missing_ramp'),
      inaccessible_stop: makeGapIcon('inaccessible_stop'),
      broken_footpath: makeGapIcon('broken_footpath'),
      missing_tactile: makeGapIcon('missing_tactile'),
    }),
    [],
  );
  const communityIcon = useMemo(() => makeCommunityIcon(), []);
  const emergencyIcon = useMemo(() => makeEmergencyIcon(), []);

  const visibleGaps = useMemo(
    () =>
      layerFilter === 'all'
        ? SEEDED_GAPS
        : layerFilter === 'community' || layerFilter === 'emergency'
          ? []
          : SEEDED_GAPS.filter(g => g.type === layerFilter),
    [layerFilter],
  );

  const visibleReports = useMemo(
    () => (layerFilter === 'all' || layerFilter === 'community' ? communityReports : []),
    [layerFilter, communityReports],
  );

  const visibleEmergency = useMemo(
    () => (layerFilter === 'all' || layerFilter === 'emergency' ? EMERGENCY_FACILITIES : []),
    [layerFilter],
  );

  const emergencySorted = useMemo(() => {
    const srcCoords = coords[source] || coords['MIT College'];
    return EMERGENCY_FACILITIES.map(f => ({
      ...f,
      distKm: haversineKm(srcCoords, f.coords),
    })).sort((a, b) => a.distKm - b.distKm);
  }, [source]);

  const smartExplanation = useMemo(() => {
    const rec = routes[recommendedIdx] || routes[0];
    if (!rec) return null;
    const others = routes
      .map((r, i) => ({ route: r, idx: i }))
      .filter(x => x.idx !== recommendedIdx);
    const comparisons = others.map(({ route }) => {
      const timeDiff = route.eta - rec.eta;
      const fareDiff = route.fare - rec.fare;
      const distDiff = Number((route.distanceKm - rec.distanceKm).toFixed(1));
      const accessDiff = rec.accessScore - route.accessScore;
      const parts: string[] = [];
      if (timeDiff > 0) parts.push(`${timeDiff} min faster`);
      else if (timeDiff < 0) parts.push(`${Math.abs(timeDiff)} min slower`);
      if (fareDiff > 0) parts.push(`₹${fareDiff} cheaper`);
      else if (fareDiff < 0) parts.push(`₹${Math.abs(fareDiff)} more`);
      if (distDiff > 0) parts.push(`${distDiff} km shorter`);
      else if (distDiff < 0) parts.push(`${Math.abs(distDiff)} km longer`);
      if (accessDiff > 0) parts.push(`+${accessDiff} access score`);
      else if (accessDiff < 0) parts.push(`${accessDiff} access score`);
      return {
        otherName: route.name,
        summary: parts.length > 0 ? parts.join(' · ') : 'Similar overall metrics',
      };
    });
    return {
      rec,
      comparisons,
      headline: `${rec.name} is recommended for ${goal} (${transportMode})`,
      detail: `${rec.eta} min · ${rec.distanceKm} km · ₹${rec.fare} · ${rec.accessScore}/100 access score.`,
    };
  }, [routes, recommendedIdx, goal, transportMode]);

  const smartAlternative = useMemo(() => {
    const rec = routes[recommendedIdx] || routes[0];
    if (!rec) return null;
    const matchingReports = communityReports.filter(
      rep => rep.location === source || rep.location === destination,
    );
    const hasIssue = !rec.suitable || matchingReports.length > 0;
    if (!hasIssue) return null;

    const candidates = routes
      .map((r, i) => ({ route: r, idx: i }))
      .filter(x => x.idx !== recommendedIdx && x.route.accessScore > rec.accessScore)
      .sort((a, b) => b.route.accessScore - a.route.accessScore);

    if (candidates.length === 0) return null;
    const bestAlt = candidates[0];
    const accessGain = bestAlt.route.accessScore - rec.accessScore;
    const reasonText = !rec.suitable
      ? rec.suitabilityReason
      : `${matchingReports.length} unverified community report(s) near ${matchingReports[0].location}.`;
    return {
      altIdx: bestAlt.idx,
      altRoute: bestAlt.route,
      currentRoute: rec,
      accessGain,
      reasonText,
    };
  }, [routes, recommendedIdx, communityReports, source, destination]);

  const mapCenter: [number, number] = [19.886, 75.337];

  return (
    <div className="app">
      <header>
        <a className="brand" href="#">
          <SetuLogo size={40} />
          <span>
            Setu<b>AI</b>
            <small>INTELLIGENT INCLUSIVE MOBILITY</small>
          </span>
        </a>
        <nav>
          <a href="#planner">Plan journey</a>
          <a href="#accessibility">Accessibility</a>
          <a href="#insights">Analytics</a>
          <a href="#emergency">Emergency</a>
          <button onClick={() => setDrawer('help')}>Help</button>
        </nav>
        <div className="head-actions">
          <select
            aria-label="Language"
            value={lang}
            onChange={e => setLang(e.target.value as 'en' | 'hi' | 'mr')}
          >
            <option value="en">EN</option>
            <option value="hi">हिंदी</option>
            <option value="mr">मराठी</option>
          </select>
          <button className="icon-btn" aria-label="Open menu" onClick={() => setDrawer('menu')}>
            <Menu />
          </button>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-bg-grid" aria-hidden="true">
            <svg viewBox="0 0 600 320" fill="none" className="hero-city-svg">
              <path d="M-20 260 Q140 160 280 210 T620 90" stroke="#2878F0" strokeOpacity="0.18" strokeWidth="2.5" strokeDasharray="6 6" />
              <path d="M-10 190 Q180 260 360 120 T630 170" stroke="#00BFA6" strokeOpacity="0.22" strokeWidth="2.5" />
              <path d="M80 -10 L180 330 M290 -10 L350 330 M470 -10 L410 330" stroke="#142D4E" strokeOpacity="0.05" strokeWidth="1.5" />
              <circle cx="148" cy="182" r="5" fill="#2878F0" fillOpacity="0.45" />
              <circle cx="280" cy="210" r="6" fill="#00BFA6" fillOpacity="0.55" />
              <circle cx="360" cy="120" r="5" fill="#43D9E8" fillOpacity="0.6" />
              <circle cx="492" cy="136" r="4.5" fill="#7C3AED" fillOpacity="0.45" />
            </svg>
          </div>
          <div className="hero-content">
            <div className="eyebrow">
              <span className="pulse" /> SETUAI – INTELLIGENT INCLUSIVE MOBILITY
            </div>
            <h1>{t.title}</h1>
            <p className="hero-tagline">Every Route. Every Ability. One Intelligent Journey.</p>
            <p className="hero-sub">{t.sub}</p>
            <div className="hero-cta-row">
              <a href="#planner" className="hero-primary-btn">
                <Navigation size={18} />
                <span>Find Your Route</span>
                <ArrowRight size={17} />
              </a>
              <button
                type="button"
                className="hero-ghost-btn"
                onClick={() => {
                  setDock(true);
                  document.getElementById('ai-assistant-panel')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }}
              >
                <Sparkles size={16} /> Ask AI Assistant
              </button>
            </div>
            <div className="hero-tags">
              <span>
                <Accessibility size={15} /> Inclusive by design
              </span>
              <span>
                <Zap size={15} /> Gemini AI powered
              </span>
              <span>
                <ShieldCheck size={15} /> Privacy first
              </span>
            </div>
          </div>
          <div className="hero-showcase">
            <div className="hero-card">
              <div className="hero-card-top">
                <span className="hero-brand-mini">
                  <SetuLogo size={28} /> SETUAI MOBILITY OS
                </span>
                <span className="live-dot">● AI SYNCED</span>
              </div>
              <div className="stat-big">
                03<span> smart routes</span>
              </div>
              <div className="mini-stats">
                <div>
                  <b>04</b>
                  <small>MODES</small>
                </div>
                <div>
                  <b>05</b>
                  <small>PRIORITIES</small>
                </div>
                <div>
                  <b>05</b>
                  <small>ACCESS NEEDS</small>
                </div>
              </div>
              <div className="hero-line" />
            </div>
            <div className="floating-stat float-a">
              <span className="fs-dot teal" />
              <div>
                <strong>Accessibility First</strong>
                <small>Real-time suitability scoring</small>
              </div>
            </div>
            <div className="floating-stat float-b">
              <span className="fs-dot blue" />
              <div>
                <strong>Live Graph Sync</strong>
                <small>Time · Distance · Cost · Traffic</small>
              </div>
            </div>
          </div>
        </section>

        <section id="planner" className="planner-grid">
          <div className="main-column">
            <div className="section-heading">
              <div>
                <span className="eyebrow">01 / JOURNEY PLANNER</span>
                <h2>Where would you like to go?</h2>
              </div>
              <span className="demo-pill">● Synced with AI</span>
            </div>

            <div className="form-card">
              <div className="form-row">
                <label>
                  {t.source}
                  <div className="input-wrap">
                    <MapPin size={17} />
                    <input list="places" value={source} onChange={e => setSource(e.target.value)} />
                  </div>
                </label>
                <button
                  className="swap"
                  onClick={() => {
                    setSource(destination);
                    setDestination(source);
                  }}
                  aria-label="Swap places"
                >
                  ⇅
                </button>
                <label>
                  {t.destination}
                  <div className="input-wrap">
                    <Navigation size={17} />
                    <input
                      list="places"
                      value={destination}
                      onChange={e => setDestination(e.target.value)}
                    />
                  </div>
                </label>
                <datalist id="places">
                  {places.map(p => (
                    <option key={p} value={p} />
                  ))}
                </datalist>
                <label className="budget">
                  {t.cost}
                  <div className="input-wrap">
                    <span>₹</span>
                    <input
                      type="number"
                      min="0"
                      value={cost}
                      onChange={e => setCost(Number(e.target.value))}
                    />
                  </div>
                </label>
              </div>

              <div className="quick">
                <span>POPULAR:</span>
                {['MIT College', 'Railway Station', 'Bibi Ka Maqbara', 'GMC'].map((p, i) => (
                  <button
                    key={p}
                    onClick={() =>
                      setDestination(
                        i === 1
                          ? 'Aurangabad Railway Station'
                          : i === 3
                            ? 'Government Medical College'
                            : p,
                      )
                    }
                  >
                    {p}
                  </button>
                ))}
              </div>

              <div className="mode-section">
                <b>
                  <Navigation size={15} /> Transport Mode
                </b>
                <div className="mode-grid">
                  {TRANSPORT_MODES.map(m => {
                    const Icon = m.icon;
                    const active = transportMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        className={`mode-card ${active ? 'active' : ''}`}
                        onClick={() => selectTransportMode(m.id)}
                      >
                        <span className="mode-icon">
                          <Icon size={18} />
                        </span>
                        <span className="mode-text">
                          <strong>{m.label}</strong>
                          <small>{m.desc}</small>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="priority-section">
                <b>
                  <Zap size={15} /> Route Priority
                </b>
                <div className="priority-grid">
                  {ROUTE_PRIORITIES.map(pr => {
                    const Icon = pr.icon;
                    const active = goal === pr.id;
                    return (
                      <button
                        key={pr.id}
                        type="button"
                        aria-pressed={active}
                        className={`priority-card ${active ? 'active' : ''}`}
                        onClick={() => {
                          setGoal(pr.id);
                          applyRoutes(
                            source,
                            destination,
                            transportMode,
                            pr.id,
                            cost,
                            accessNeeds,
                            `Ranked routes by ${pr.label} — recommended route updated.`,
                          );
                        }}
                      >
                        <span className="priority-icon">
                          <Icon size={16} />
                        </span>
                        <span className="priority-text">
                          <strong>{pr.label}</strong>
                          <small>{pr.desc}</small>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <section id="accessibility" className="access-section">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">02 / INCLUSIVE ROUTING</span>
                  <h2>Accessibility Preferences</h2>
                </div>
                <span className="demo-pill">Multi-select enabled</span>
              </div>
              <div className="access-card">
                <p className="access-sub">
                  Select one or more requirements. SetuAI evaluates every route and explains why it
                  is suitable or unsuitable for your needs.
                </p>
                <div className="access-grid">
                  {ACCESS_OPTIONS.map(opt => {
                    const Icon = opt.icon;
                    const active = accessNeeds.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        className={`access-option ${active ? 'active' : ''}`}
                        onClick={() => toggleAccessNeed(opt.id)}
                      >
                        <span className="access-opt-icon">
                          <Icon size={17} />
                        </span>
                        <span className="access-opt-text">
                          <strong>{opt.label}</strong>
                          <small>{opt.desc}</small>
                        </span>
                        <span className="access-check">{active ? <Check size={13} /> : ''}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="find-route-cta">
                <button
                  type="button"
                  className="find-best-btn"
                  onClick={() => calculate()}
                  disabled={busy}
                >
                  <Navigation size={19} />
                  <span>{busy ? 'Finding Best Route…' : 'Find Best Route'}</span>
                  <ArrowRight size={19} />
                </button>
                <small>
                  Calculates 3 routes for {transportMode} · {goal} · {accessNeeds.join(', ')}
                </small>
              </div>
            </section>

            <div id="live-map-card" className="map-card">
              <div className="map-title">
                <div>
                  <h3>Live mobility map</h3>
                  <p>
                    {source} → {destination} · {transportMode} · OpenStreetMap
                  </p>
                </div>
                <span className="map-legend">
                  <i /> 3 route overlays
                </span>
              </div>
              <div className="layer-filter-bar" aria-label="Map marker layers">
                {(
                  [
                    { id: 'all', label: 'All Layers' },
                    { id: 'missing_ramp', label: 'Missing Ramp' },
                    { id: 'inaccessible_stop', label: 'Bus Stop' },
                    { id: 'broken_footpath', label: 'Footpath' },
                    { id: 'missing_tactile', label: 'Tactile Path' },
                    { id: 'community', label: `Community (${communityReports.length})` },
                    { id: 'emergency', label: 'Emergency' },
                  ] as { id: MapLayerFilter; label: string }[]
                ).map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    className={layerFilter === tab.id ? 'active' : ''}
                    onClick={() => setLayerFilter(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <MapContainer
                center={mapCenter}
                zoom={13}
                scrollWheelZoom={true}
                style={{ height: '390px', width: '100%' }}
              >
                <TileLayer
                  attribution="&copy; OpenStreetMap contributors"
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <MapUpdater routes={routes} focusPoint={focusPoint} />
                {routes.map((r, idx) => (
                  <Polyline
                    key={`${r.name}-${idx}`}
                    positions={r.points}
                    pathOptions={{
                      color: r.color,
                      weight: selected === idx || recommendedIdx === idx ? 7 : 4,
                      opacity: selected === idx || recommendedIdx === idx ? 1 : 0.58,
                    }}
                  />
                ))}
                {Object.entries(coords).map(([name, pos]) => (
                  <Marker key={name} position={pos}>
                    <Popup>
                      <b>{name}</b>
                      <br />
                      {name === source ? 'Starting point' : name === destination ? 'Destination' : 'Route landmark'}
                    </Popup>
                  </Marker>
                ))}
                {visibleGaps.map(gap => (
                  <Marker key={gap.id} position={gap.coords} icon={gapIcons[gap.type]}>
                    <Popup>
                      <b>{gap.title}</b>
                      <br />
                      <small>{GAP_META[gap.type].label} · Severity: {gap.severity}</small>
                      <br />
                      <span>{gap.description}</span>
                      <br />
                      <em>{gap.dataSource}</em>
                    </Popup>
                  </Marker>
                ))}
                {visibleReports.map(rep => (
                  <Marker key={rep.id} position={rep.coords} icon={communityIcon}>
                    <Popup>
                      <b>Community Report: {rep.issueType}</b>
                      <br />
                      <small>Near {rep.location} · Unverified</small>
                      <br />
                      <span>{rep.description}</span>
                      <br />
                      <em>Submitted locally in this browser</em>
                    </Popup>
                  </Marker>
                ))}
                {visibleEmergency.map(fac => (
                  <Marker key={fac.id} position={fac.coords} icon={emergencyIcon}>
                    <Popup>
                      <b>{fac.name}</b>
                      <br />
                      <small>{fac.category} · Informational only</small>
                      <br />
                      <span>{fac.note}</span>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
              <div className="map-foot">
                <span>ⓘ Gap & emergency markers are illustrative demo data; community reports are unverified.</span>
                <span>Map data © OpenStreetMap</span>
              </div>
            </div>

            <div className="gap-detector-card">
              <div className="gap-detector-head">
                <div>
                  <span className="eyebrow">USP · AI ACCESSIBILITY GAP DETECTOR</span>
                  <h3>Detected barriers & community reports</h3>
                  <p>Click any item to focus the map marker. Illustrative demo data is clearly labelled.</p>
                </div>
                <button type="button" className="report-btn" onClick={() => setDrawer('report')}>
                  <Flag size={15} /> Report Accessibility Issue
                </button>
              </div>
              <div className="gap-detector-grid">
                {SEEDED_GAPS.map(gap => (
                  <button
                    key={gap.id}
                    type="button"
                    className="gap-item-card"
                    onClick={() => {
                      setLayerFilter(gap.type);
                      focusOnMap(gap.coords, gap.title);
                    }}
                  >
                    <span
                      className="gap-dot-badge"
                      style={{ background: GAP_META[gap.type].color }}
                    >
                      {GAP_META[gap.type].short}
                    </span>
                    <span className="gap-item-body">
                      <strong>
                        {gap.title}
                        <em className={`sev ${gap.severity.toLowerCase()}`}>{gap.severity}</em>
                      </strong>
                      <small>{gap.description}</small>
                      <span className="source-tag demo">Illustrative Demo Data · {gap.location}</span>
                    </span>
                  </button>
                ))}
              </div>
              {communityReports.length > 0 && (
                <div className="community-list">
                  <b>Your Submitted Community Reports ({communityReports.length})</b>
                  {communityReports.map(rep => (
                    <div key={rep.id} className="community-item">
                      <button
                        type="button"
                        className="community-focus"
                        onClick={() => {
                          setLayerFilter('community');
                          focusOnMap(rep.coords, rep.issueType);
                        }}
                      >
                        <span className="gap-dot-badge community">C</span>
                        <span>
                          <strong>{rep.issueType} · {rep.location}</strong>
                          <small>{rep.description}</small>
                          <span className="source-tag unverified">Unverified Community Report · Saved locally</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        className="delete-report-btn"
                        aria-label="Remove community report"
                        onClick={() => deleteCommunityReport(rep.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="routes-head">
              <div>
                <span className="eyebrow">03 / COMPARE & CHOOSE</span>
                <h2>{t.routes}</h2>
              </div>
              <span className="result-count">03 ALTERNATIVES</span>
            </div>

            {smartExplanation && (
              <div className="smart-explain-card">
                <div className="smart-explain-head">
                  <span className="spark">
                    <Sparkles size={16} />
                  </span>
                  <div>
                    <small>USP · AI SMART ROUTE EXPLANATION</small>
                    <strong>{smartExplanation.headline}</strong>
                    <p>{smartExplanation.detail}</p>
                  </div>
                </div>
                <div className="smart-compare-grid">
                  {smartExplanation.comparisons.map(c => (
                    <div key={c.otherName} className="smart-compare-pill">
                      <b>vs. {c.otherName}</b>
                      <span>{c.summary}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {smartAlternative && (
              <div className="smart-alt-banner" role="status">
                <div className="smart-alt-info">
                  <AlertTriangle size={18} />
                  <div>
                    <strong>Smart Alternative Route Suggested</strong>
                    <p>
                      <b>{smartAlternative.currentRoute.name}</b> has an accessibility concern (
                      {smartAlternative.reasonText}). <b>{smartAlternative.altRoute.name}</b> offers{' '}
                      <b>+{smartAlternative.accessGain} access score</b> ({smartAlternative.altRoute.accessScore}/100)
                      with {smartAlternative.altRoute.walk} m walk and {smartAlternative.altRoute.eta} min ETA.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="smart-alt-btn"
                  onClick={() => {
                    setRecommendedIdx(smartAlternative.altIdx);
                    setSelected(smartAlternative.altIdx);
                    setNotice(
                      `Switched recommendation to ${smartAlternative.altRoute.name} — map, cards, and graph synced.`,
                    );
                  }}
                >
                  Switch to {smartAlternative.altRoute.name} <ArrowRight size={15} />
                </button>
              </div>
            )}

            <div className="route-list">
              {routes.map((r, i) => (
                <button
                  className={`route-card ${selected === i ? 'chosen' : ''}`}
                  key={`${r.name}-${i}`}
                  onClick={() => setSelected(i)}
                >
                  <span className="route-mark" style={{ background: r.color }}>
                    {i + 1}
                  </span>
                  <span className="route-info">
                    <b>
                      {r.name}
                      {i === recommendedIdx && <em>RECOMMENDED</em>}
                    </b>
                    <small>{r.note}</small>
                    <span className={`suit-badge ${r.suitable ? 'ok' : 'warn'}`}>
                      {r.suitable ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />}
                      {r.suitabilityReason}
                    </span>
                    <span className="route-metrics">
                      <span>
                        <Clock size={14} />
                        {r.eta} min
                      </span>
                      <span>
                        <RouteIcon size={13} />
                        {r.distanceKm} km
                      </span>
                      <span>
                        <WalletIcon />
                        {r.fare}
                      </span>
                      <span>
                        <Footprints size={14} />
                        {r.walk} m
                      </span>
                      <span>
                        <SlidersHorizontal size={13} />
                        {r.traffic}% traffic
                      </span>
                    </span>
                  </span>
                  <span className="gap-score">
                    <b>{r.accessScore}</b>
                    <small>ACCESS SCORE</small>
                  </span>
                  <span className="radio">{selected === i ? <Check size={15} /> : ''}</span>
                </button>
              ))}
            </div>

            <div id="insights" className="insight-card">
              <div className="insight-top">
                <div>
                  <span className="eyebrow">04 / LIVE ROUTE ANALYTICS</span>
                  <h2>Route comparison statistics</h2>
                  <p className="insight-subtitle">Synced to: {activeTripLabel}</p>
                </div>
                <span className="chart-badge">LIVE SYNC</span>
              </div>

              <div className="metric-tabs" role="tablist" aria-label="Graph metric view">
                {(
                  [
                    { id: 'all', label: 'All Metrics' },
                    { id: 'eta', label: 'Time' },
                    { id: 'distance', label: 'Distance' },
                    { id: 'fare', label: 'Cost' },
                    { id: 'walk', label: 'Walk' },
                    { id: 'traffic', label: 'Traffic' },
                    { id: 'access', label: 'Accessibility' },
                  ] as { id: MetricView; label: string }[]
                ).map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={metricView === tab.id}
                    className={metricView === tab.id ? 'active' : ''}
                    onClick={() => setMetricView(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="chart-wrap">
                <Bar data={chartData} options={chartOptions} />
              </div>

              <div className="gap-panel">
                <div className="gap-heading">
                  <div className="gap-icon">
                    <Accessibility />
                  </div>
                  <div>
                    <b>{t.gaps}</b>
                    <small>
                      Based on selected route: {routes[selected]?.name} (Gap score{' '}
                      {routes[selected]?.gap}/100)
                    </small>
                  </div>
                  <button onClick={() => setDrawer('gaps')}>
                    View details <ArrowRight size={15} />
                  </button>
                </div>
                <div className="gap-items">
                  <span>
                    <i className={routes[selected]?.features.wheelchair ? 'good' : 'warn'} /> Ramp
                    continuity <b>{routes[selected]?.features.wheelchair ? '0 gaps' : '2 gaps'}</b>
                  </span>
                  <span>
                    <i className={routes[selected]?.features.tactileAudio ? 'good' : 'warn'} />{' '}
                    Audio / tactile cues{' '}
                    <b>{routes[selected]?.features.tactileAudio ? 'Available' : 'Limited'}</b>
                  </span>
                  <span>
                    <i className={routes[selected]?.traffic < 45 ? 'good' : 'warn'} /> Traffic load{' '}
                    <b>
                      {routes[selected]?.traffic}% ({routes[selected]?.traffic < 45 ? 'Low' : 'Moderate'})
                    </b>
                  </span>
                </div>
              </div>
            </div>

            <section id="emergency" className="emergency-card">
              <div className="emergency-head">
                <div className="emergency-icon">
                  <ShieldAlert size={20} />
                </div>
                <div>
                  <span className="eyebrow">USP · EMERGENCY-FRIENDLY NAVIGATION</span>
                  <h3>Nearby hospitals & emergency facilities</h3>
                  <p>
                    Informational markers sorted by distance from {source}. SetuAI does not provide
                    emergency dispatch services — dial official local emergency numbers for urgent help.
                  </p>
                </div>
              </div>
              <div className="emergency-grid">
                {emergencySorted.map(fac => (
                  <div key={fac.id} className="emergency-item">
                    <div className="emergency-item-top">
                      <span className="em-badge">
                        <Hospital size={13} /> {fac.category}
                      </span>
                      <span className="em-dist">{fac.distKm} km</span>
                    </div>
                    <strong>{fac.name}</strong>
                    <small>{fac.note}</small>
                    <div className="emergency-actions">
                      <button
                        type="button"
                        onClick={() => {
                          setLayerFilter('emergency');
                          focusOnMap(fac.coords, fac.name);
                        }}
                      >
                        Show on map
                      </button>
                      {coords[fac.name] && (
                        <button
                          type="button"
                          className="em-route-btn"
                          onClick={() => {
                            setDestination(fac.name);
                            setGoal('Most Accessible');
                            calculate(source, fac.name, transportMode, cost, 'Most Accessible', accessNeeds);
                          }}
                        >
                          Plan accessible route
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <aside id="ai-assistant-panel" className={`assistant ${dock ? '' : 'collapsed'}`}>
            <div className="assistant-head">
              <div className="bot-avatar">
                <SetuLogo size={32} />
              </div>
              <div>
                <b>{t.assistant}</b>
                <small>
                  <i /> Ready to help · Gemini + fallback
                </small>
              </div>
              <button aria-label="Collapse assistant" onClick={() => setDock(!dock)}>
                <ChevronDown />
              </button>
            </div>
            {dock && (
              <>
                <div className="assistant-intro">
                  <span className="spark">
                    <Sparkles size={16} />
                  </span>
                  <b>Hi there! Let’s plan your journey.</b>
                  <p>
                    Share your source, destination, mode, budget, or accessibility needs — I will
                    update the map, cards, and graph together.
                  </p>
                </div>
                <div className="suggestions">
                  <span>TRY ASKING</span>
                  {[
                    'From Railway Station to MIT College by bus with wheelchair assistance',
                    'Go to Prozone Mall by car with elderly assistance',
                    'Walk to Bibi Ka Maqbara with visual assistance',
                  ].map(q => (
                    <button key={q} onClick={() => setChat(q)}>
                      {q}
                      <ArrowRight size={14} />
                    </button>
                  ))}
                </div>
                <div className="chat-messages" aria-live="polite">
                  {messages.map((m, i) => (
                    <div key={i} className={`bubble ${m.role}`}>
                      {m.role === 'ai' && <Bot size={15} />}
                      <span>{m.text}</span>
                      {m.role === 'ai' && (
                        <button title="Read aloud" onClick={() => speak(m.text)}>
                          <AudioLines size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                  {busy && <div className="typing">SetuAI is updating routes & graph…</div>}
                </div>
                <form
                  className="chat-input"
                  onSubmit={e => {
                    e.preventDefault();
                    ask();
                  }}
                >
                  <input
                    aria-label="Ask SetuAI"
                    placeholder={t.placeholder}
                    value={chat}
                    onChange={e => setChat(e.target.value)}
                  />
                  <button type="button" aria-label="Voice input" onClick={mic}>
                    <Mic size={17} />
                  </button>
                  <button className="send" aria-label="Send message">
                    <Send size={16} />
                  </button>
                </form>
                <div className="assistant-note">
                  <ShieldCheck size={13} /> Your messages are processed for trip planning.
                </div>
              </>
            )}
          </aside>
        </section>

        <section className="bottom-cta">
          <div>
            <span className="eyebrow">HELP MAKE NAVIGATION BETTER</span>
            <h2>Every journey can improve the next one.</h2>
            <p>Report a missing ramp, a poorly lit stop, or an accessibility barrier.</p>
          </div>
          <div className="cta-actions">
            <button className="primary" onClick={() => setDrawer('report')}>
              <Flag size={16} /> Report Accessibility Issue
            </button>
            <button className="secondary-btn" onClick={() => setDrawer('feedback')}>
              Share feedback <Heart size={15} />
            </button>
          </div>
        </section>
      </main>

      <footer>
        <div className="brand footer-brand">
          <SetuLogo size={34} />
          <span>
            Setu<b>AI</b>
            <small>INTELLIGENT INCLUSIVE MOBILITY</small>
          </span>
        </div>
        <span>Every Route. Every Ability. One Intelligent Journey.</span>
        <div>
          <button onClick={() => setDrawer('privacy')}>Privacy</button>
          <button onClick={() => setDrawer('help')}>Help & support</button>
          <button onClick={() => setDrawer('plans')}>SetuAI Pro</button>
        </div>
      </footer>

      <button
        type="button"
        className="ai-fab"
        aria-label="Open AI Travel Assistant"
        onClick={() => {
          setDock(true);
          document.getElementById('ai-assistant-panel')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }}
      >
        <SetuLogo size={26} />
        <span>Ask SetuAI</span>
      </button>

      {notice && (
        <div className="toast" role="status">
          {notice}
          <button onClick={() => setNotice('')}>
            <X size={14} />
          </button>
        </div>
      )}

      {drawer && (
        <div className="overlay" onClick={() => setDrawer('')}>
          <section className="drawer" onClick={e => e.stopPropagation()}>
            <button className="close" onClick={() => setDrawer('')}>
              <X />
            </button>
            {drawer === 'report' ? (
              <>
                <span className="eyebrow">COMMUNITY ACCESSIBILITY REPORTING</span>
                <h2>Report Accessibility Issue</h2>
                <p>
                  Help flag barriers on the map. Submitted reports are stored locally in your
                  browser and clearly marked as <b>unverified community reports</b>.
                </p>
                <label className="drawer-field">
                  Issue type
                  <select
                    value={reportIssueType}
                    onChange={e => setReportIssueType(e.target.value as CommunityIssueType)}
                  >
                    {COMMUNITY_ISSUE_TYPES.map(tName => (
                      <option key={tName} value={tName}>
                        {tName}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="drawer-field">
                  Nearby location
                  <select
                    value={reportLocation}
                    onChange={e => setReportLocation(e.target.value)}
                  >
                    {places.map(p => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="drawer-field">
                  Description
                  <textarea
                    value={reportDescription}
                    onChange={e => setReportDescription(e.target.value)}
                    placeholder="Describe the missing ramp, broken footpath, inaccessible stop, lift issue or unsafe crossing…"
                  />
                </label>
                <button className="primary full" onClick={submitCommunityReport}>
                  Submit Report <ArrowRight size={16} />
                </button>
              </>
            ) : drawer === 'feedback' ? (
              <>
                <span className="eyebrow">COMMUNITY CONTRIBUTION</span>
                <h2>Help improve local mobility</h2>
                <p>How was your planning experience?</p>
                <div className="stars">
                  {[1, 2, 3, 4, 5].map(n => (
                    <button
                      key={n}
                      onClick={() => setFeedback(n)}
                      style={{ opacity: n <= feedback ? 1 : 0.3 }}
                    >
                      <Star fill="currentColor" />
                    </button>
                  ))}
                </div>
                <textarea
                  id="feedback"
                  placeholder="Describe a missing ramp, lighting issue, inaccessible stop or suggestion…"
                />
                <button
                  className="primary full"
                  onClick={() => {
                    localStorage.setItem(
                      'setuai-feedback',
                      JSON.stringify({
                        rating: feedback,
                        text: (document.getElementById('feedback') as HTMLTextAreaElement).value,
                        date: new Date().toISOString(),
                      }),
                    );
                    setDrawer('');
                    setNotice('Thank you — your feedback is saved on this device.');
                  }}
                >
                  Submit feedback <ArrowRight />
                </button>
              </>
            ) : drawer === 'privacy' ? (
              <>
                <span className="eyebrow">YOUR DATA, YOUR CONTROL</span>
                <h2>Privacy policy</h2>
                <p>
                  SetuAI is a smart navigation demonstration. Trip preferences are used to calculate
                  route suggestions. Feedback is stored in your browser’s localStorage. The optional
                  Gemini endpoint receives the text you submit for preference extraction when an API
                  key is configured. Do not submit sensitive personal or medical information. No
                  account or payment is required in this demo.
                </p>
              </>
            ) : drawer === 'help' ? (
              <>
                <span className="eyebrow">HERE TO HELP</span>
                <h2>Help & support</h2>
                <p>
                  <b>Transport Mode:</b> Choose Walking, Bike, Car, or Bus before searching, or ask
                  the AI assistant to switch modes automatically.
                </p>
                <p>
                  <b>Accessibility:</b> Select one or more options in Accessibility Preferences.
                  Each route card explains whether it is suitable for your needs.
                </p>
                <p>
                  <b>Voice:</b> Select the language, press the microphone and allow browser
                  microphone access. Use the speaker icon to hear AI replies.
                </p>
              </>
            ) : drawer === 'plans' ? (
              <>
                <span className="eyebrow">COMING SOON</span>
                <h2>Choose how you travel</h2>
                <div className="plan">
                  <b>Free · ₹0</b>
                  <p>
                    Route comparison, transport modes, accessibility preferences, and community gap
                    reports.
                  </p>
                </div>
                <div className="plan pro">
                  <b>Pro · Concept plan</b>
                  <p>
                    Ad-free experience, crowding and delay alerts, and saved accessibility profiles.
                    Subscription and live alerts are not activated in this demo.
                  </p>
                </div>
              </>
            ) : drawer === 'gaps' ? (
              <>
                <span className="eyebrow">CORRIDOR AUDIT</span>
                <h2>Accessibility gaps identified</h2>
                <div className="gap-detail">
                  <b>Ramp continuity · {routes[selected]?.features.wheelchair ? '0 gaps' : '2 gaps'}</b>
                  <p>
                    {routes[selected]?.features.wheelchair
                      ? 'Curb ramps are marked continuous along this route corridor.'
                      : 'Potential missing curb ramps near selected corridor crossings. Requires on-site verification.'}
                  </p>
                </div>
                <div className="gap-detail">
                  <b>Audio & tactile cues · {routes[selected]?.features.tactileAudio ? 'Available' : 'Limited'}</b>
                  <p>
                    {routes[selected]?.features.tactileAudio
                      ? 'Audio announcements and tactile paving are available at key points.'
                      : 'Limited guidance markers reported. Consider the recommended accessible route.'}
                  </p>
                </div>
                <div className="gap-detail">
                  <b>Traffic load · {routes[selected]?.traffic}%</b>
                  <p>Estimated congestion along the selected {transportMode.toLowerCase()} route.</p>
                </div>
              </>
            ) : (
              <>
                <h2>Explore SetuAI</h2>
                <button onClick={() => setDrawer('feedback')}>Feedback</button>
                <button onClick={() => setDrawer('privacy')}>Privacy</button>
                <button onClick={() => setDrawer('plans')}>Plans</button>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function WalletIcon() {
  return <span aria-hidden="true">₹</span>;
}
