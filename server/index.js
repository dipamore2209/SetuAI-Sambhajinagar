import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenerativeAI } from '@google/generative-ai';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

const PLACE_MATCHERS = [
  { name: 'MIT College', keys: ['mit college', 'mit', 'college'] },
  { name: 'Aurangabad Railway Station', keys: ['aurangabad railway station', 'railway station', 'train station', 'station'] },
  { name: 'Bibi Ka Maqbara', keys: ['bibi ka maqbara', 'maqbara', 'bibi'] },
  { name: 'Government Medical College', keys: ['government medical college', 'medical college', 'gmc', 'hospital'] },
  { name: 'Kranti Chowk', keys: ['kranti chowk', 'kranti'] },
  { name: 'Cidco Bus Stand', keys: ['cidco bus stand', 'bus stand', 'cidco'] },
  { name: 'Dr. Babasaheb Ambedkar Marathwada University', keys: ['dr. babasaheb ambedkar marathwada university', 'bamu', 'university'] },
  { name: 'Prozone Mall', keys: ['prozone mall', 'prozone', 'mall'] },
];

const ALL_ACCESS_OPTIONS = [
  'Wheelchair Assistance',
  'Blind / Visual Assistance',
  'Deaf / Hearing Assistance',
  'Elderly Assistance',
  'No Special Assistance',
];

const ALL_PRIORITIES = [
  'Fastest Route',
  'Shortest Route',
  'Minimum Cost',
  'Least Traffic',
  'Most Accessible',
];

function normalizePriority(raw, fallback = 'Most Accessible') {
  const t = String(raw || '').toLowerCase();
  if (/fastest|quickest|minimum time|min time|less time|hurry|fast|जल्दी|वेगवान|कमी वेळ/.test(t)) return 'Fastest Route';
  if (/shortest|minimum distance|min distance|nearest|short distance|short|सबसे छोटा|कमी अंतर|लहान/.test(t)) return 'Shortest Route';
  if (/cheapest|minimum cost|min cost|lowest fare|lowest cost|cheaper|budget|save money|affordable|cost|सस्ता|कमी खर्च|स्वस्त/.test(t)) return 'Minimum Cost';
  if (/least traffic|avoid traffic|low traffic|no traffic|less traffic|less congestion|traffic|भीड़|ट्रॅफिक|गर्दी/.test(t)) return 'Least Traffic';
  if (/most accessible|best accessibility|accessible|barrier[- ]?free|inclusive|सुगम|सुलभ/.test(t)) return 'Most Accessible';
  return fallback;
}

function normalizeTransportMode(raw, fallback = 'Bus') {
  const t = String(raw || '').toLowerCase();
  if (/walk|foot|pedestrian|चालत|पैदल/.test(t)) return 'Walking';
  if (/bike|bicycle|cycle|scooter|two[- ]?wheeler|motorbike|साइकिल|बाईक|दुचाकी/.test(t)) return 'Bike';
  if (/car|cab|taxi|auto|drive|rickshaw|कार|टॅक्सी|ऑटो/.test(t)) return 'Car';
  if (/bus|transit|public|train|metro|बस/.test(t)) return 'Bus';
  return fallback;
}

function normalizeAccessibilityList(input) {
  const items = Array.isArray(input) ? input : input ? [input] : [];
  const joined = items.join(' ').toLowerCase();
  const out = [];
  if (/wheelchair|ramp|step[- ]?free|व्हीलचेयर|व्हीलचेअर/.test(joined)) out.push('Wheelchair Assistance');
  if (/blind|visual|vision|low vision|braille|अंध|दृष्टि|दृष्टी/.test(joined)) out.push('Blind / Visual Assistance');
  if (/deaf|hearing|audio|sign|बधिर|श्रवण|कान/.test(joined)) out.push('Deaf / Hearing Assistance');
  if (/elderly|senior|old age|older|बुजुर्ग|ज्येष्ठ/.test(joined)) out.push('Elderly Assistance');
  if (out.length === 0) {
    if (/no special|none|standard|normal/.test(joined)) return ['No Special Assistance'];
    return [];
  }
  return out;
}

function detectPlaces(message) {
  const lower = message.toLowerCase();
  const hits = [];
  for (const place of PLACE_MATCHERS) {
    let bestIdx = -1;
    let bestLen = 0;
    for (const key of place.keys) {
      const idx = lower.indexOf(key);
      if (idx !== -1 && (bestIdx === -1 || idx < bestIdx || (idx === bestIdx && key.length > bestLen))) {
        bestIdx = idx;
        bestLen = key.length;
      }
    }
    if (bestIdx !== -1) {
      hits.push({ name: place.name, idx: bestIdx });
    }
  }
  hits.sort((a, b) => a.idx - b.idx);
  const unique = [];
  for (const h of hits) {
    if (!unique.includes(h.name)) unique.push(h.name);
  }
  return unique;
}

function parseBudget(message) {
  const match = message.match(/(?:₹|rs\.?|rupees?|under|below|budget|max)\s*(\d{1,4})/i) || message.match(/(\d{1,4})\s*(?:₹|rs\.?|rupees?)/i);
  if (match) {
    const val = Number(match[1]);
    if (Number.isFinite(val) && val > 0) return val;
  }
  return null;
}

function parseMaxWalk(message) {
  const kmMatch = message.match(/(\d+(?:\.\d+)?)\s*(?:km|kilometer|kilometre)/i);
  if (kmMatch) return Math.round(Number(kmMatch[1]) * 1000);
  const mMatch = message.match(/(\d{2,4})\s*(?:m|meter|metre|meters|metres)/i);
  if (mMatch) return Number(mMatch[1]);
  return null;
}

function fallback(message, currentState = {}) {
  const lower = message.toLowerCase();
  const foundPlaces = detectPlaces(message);

  // Check explicit "from X to Y" or "to Y"
  let source = currentState.source || 'MIT College';
  let destination = currentState.destination || 'Bibi Ka Maqbara';

  const fromToMatch = lower.match(/from\s+(.+?)\s+to\s+(.+?)(?:\s+(?:by|via|under|in|with|for|within)|[,.]|$)/i);
  if (fromToMatch) {
    const fromHits = detectPlaces(fromToMatch[1]);
    const toHits = detectPlaces(fromToMatch[2]);
    if (fromHits[0]) source = fromHits[0];
    if (toHits[0]) destination = toHits[0];
  } else if (foundPlaces.length >= 2) {
    source = foundPlaces[0];
    destination = foundPlaces[1];
  } else if (foundPlaces.length === 1) {
    destination = foundPlaces[0];
    if (source === destination) {
      source = destination === 'MIT College' ? 'Aurangabad Railway Station' : 'MIT College';
    }
  }

  const transportMode = /walk|foot|pedestrian|bike|bicycle|cycle|scooter|car|cab|taxi|auto|drive|bus|transit|public|चालत|पैदल|बाईक|कार|बस/i.test(message)
    ? normalizeTransportMode(message, currentState.transportMode || 'Bus')
    : (currentState.transportMode || 'Bus');

  const detectedNeeds = normalizeAccessibilityList(message);
  const accessibilityNeeds = detectedNeeds.length > 0
    ? detectedNeeds
    : (Array.isArray(currentState.accessibilityNeeds) && currentState.accessibilityNeeds.length > 0
      ? currentState.accessibilityNeeds
      : ['No Special Assistance']);

  const parsedCost = parseBudget(message);
  const maxCost = parsedCost ?? (currentState.maxCost || (transportMode === 'Walking' ? 0 : transportMode === 'Car' ? 150 : transportMode === 'Bike' ? 50 : 30));

  const parsedWalk = parseMaxWalk(message);
  const maxWalk = parsedWalk ?? (accessibilityNeeds.includes('Wheelchair Assistance') || accessibilityNeeds.includes('Elderly Assistance') ? 450 : 800);

  const detectedPriority = normalizePriority(message, null);
  const priority = detectedPriority || currentState.priority || 'Most Accessible';

  const language = /मराठी|marathi/i.test(message) ? 'mr' : /हिंदी|hindi/i.test(message) ? 'hi' : (currentState.language || 'en');

  const accessSummary = accessibilityNeeds.includes('No Special Assistance')
    ? 'standard accessibility'
    : accessibilityNeeds.join(', ');

  return {
    source,
    destination,
    transportMode,
    priority,
    maxCost,
    maxWalk,
    accessibility: accessibilityNeeds[0],
    accessibilityNeeds,
    language,
    explanation: `Updated your plan from ${source} to ${destination} by ${transportMode} (${priority}) with ${accessSummary}${parsedCost ? ` and budget ₹${parsedCost}` : ''}.`,
  };
}

app.get('/api/health', (_, res) => res.json({
  ok: true,
  service: 'SetuAI',
  geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
}));

app.post('/api/parse-trip', async (req, res) => {
  const message = String(req.body?.message || '').slice(0, 2000);
  const currentState = req.body?.currentState && typeof req.body.currentState === 'object'
    ? req.body.currentState
    : {};

  if (!message.trim()) return res.status(400).json({ error: 'Message is required' });

  try {
    if (!process.env.GEMINI_API_KEY?.trim()) {
      return res.json({ ...fallback(message, currentState), mode: 'local-fallback' });
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            source: { type: 'STRING' },
            destination: { type: 'STRING' },
            transportMode: { type: 'STRING', enum: ['Walking', 'Bike', 'Car', 'Bus'] },
            priority: { type: 'STRING', enum: ALL_PRIORITIES },
            maxCost: { type: 'NUMBER' },
            maxWalk: { type: 'NUMBER' },
            accessibilityNeeds: {
              type: 'ARRAY',
              items: { type: 'STRING', enum: ALL_ACCESS_OPTIONS },
            },
            language: { type: 'STRING', enum: ['en', 'hi', 'mr'] },
            explanation: { type: 'STRING' },
          },
          required: ['source', 'destination', 'transportMode', 'priority', 'maxCost', 'maxWalk', 'accessibilityNeeds', 'language', 'explanation'],
        },
      },
    });

    const knownPlaces = PLACE_MATCHERS.map(p => p.name).join(', ');
    const prompt = `Parse this travel request for SetuAI. Known locations: ${knownPlaces}. Current state: ${JSON.stringify(currentState)}. If the user does not specify source or destination, keep the current state value. Map transportMode to one of: Walking, Bike, Car, Bus. Map priority to one of: ${ALL_PRIORITIES.join(', ')}. Map accessibilityNeeds to one or more of: ${ALL_ACCESS_OPTIONS.join(', ')}. Return valid structured JSON. User language can be English (en), Hindi (hi) or Marathi (mr). Request: ${message}`;
    const result = await model.generateContent(prompt);
    const parsed = JSON.parse(result.response.text());

    const transportMode = normalizeTransportMode(parsed.transportMode, currentState.transportMode || 'Bus');
    const priority = normalizePriority(parsed.priority, currentState.priority || 'Most Accessible');
    const normalizedNeeds = normalizeAccessibilityList(parsed.accessibilityNeeds);
    const accessibilityNeeds = normalizedNeeds.length > 0 ? normalizedNeeds : ['No Special Assistance'];

    res.json({
      source: parsed.source || currentState.source || 'MIT College',
      destination: parsed.destination || currentState.destination || 'Bibi Ka Maqbara',
      transportMode,
      priority,
      maxCost: Number.isFinite(Number(parsed.maxCost)) ? Number(parsed.maxCost) : 30,
      maxWalk: Number.isFinite(Number(parsed.maxWalk)) ? Number(parsed.maxWalk) : 500,
      accessibility: accessibilityNeeds[0],
      accessibilityNeeds,
      language: ['en', 'hi', 'mr'].includes(parsed.language) ? parsed.language : 'en',
      explanation: parsed.explanation || 'Updated your travel preferences based on your request.',
      mode: 'gemini',
    });
  } catch (e) {
    console.error('Gemini parse fallback:', e.message);
    res.json({ ...fallback(message, currentState), mode: 'local-fallback' });
  }
});

app.listen(process.env.PORT || 4000, () => console.log(`SetuAI API running on ${process.env.PORT || 4000}`));
