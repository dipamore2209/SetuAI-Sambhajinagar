# SetuAI Sambhajinagar

AI personal travel assistant and public-transport accessibility gap demo for Chhatrapati Sambhajinagar, Maharashtra.

## Quick start
1. Install Node.js 20+.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and optionally add your Gemini API key.
4. Run `npm run dev`. Frontend: `http://localhost:5173`; API: `http://localhost:4000`.
5. For a production frontend build run `npm run build`; start API with `npm run server`.

## Gemini configuration
Set `GEMINI_API_KEY` in the server environment (never expose it in a `VITE_` variable or browser code). Optional `GEMINI_MODEL` defaults to `gemini-2.0-flash`. `/api/parse-trip` requests JSON structured output for source, destination, budget, walking limit, accessibility preference, language and explanation. If no key is present, or Gemini fails, deterministic local parsing is returned so an offline demo remains usable.

## Architecture
```text
Browser (React + TypeScript + Vite)
  ├── Trip form / preferences / AI chat / Web Speech
  ├── Leaflet + OpenStreetMap route overlays
  ├── Recharts-style Chart.js usage comparison
  └── localStorage feedback
          │ same-origin /api
          ▼
Express API
  └── Gemini structured JSON parser
        └── deterministic fallback (no key / API error)
```

## Included demo capabilities
- Responsive route-planning dashboard, three seeded alternatives and interactive map.
- English, Hindi and Marathi UI labels; Web Speech microphone and speech readout.
- Gemini-backed natural-language preference parsing with local fallback.
- Route comparison, usage-index chart and seeded accessibility-gap drawer.
- Feedback persistence, privacy/help drawers and concept Free/Pro plan panel.

## Important demo limitations
Routes, ETAs, fares, congestion, usage and accessibility-gap values are illustrative seeded data, not live transit feeds or verified accessibility audits. The map uses public OpenStreetMap tiles and requires internet access for tiles. The app does not currently integrate real bus timetables, live GPS, payment, accounts, subscriptions, crowding feeds or emergency-grade navigation. Do not represent demo accessibility scores as verified safety guarantees.

## Two-minute judge demo
1. Open the home page and point out the three-part workflow: planner/map, AI assistant, route analytics.
2. Choose MIT College → Bibi Ka Maqbara, budget ₹30, and Wheelchair + Most accessible; click Find best route.
3. Show three colored routes and compare ETA, fare, walk distance and gap score. Select another route to highlight it on the map.
4. Ask the assistant: “I want to reach college in 30 minutes. I have only ₹30 and cannot walk more than 500 metres.” Show the parsed preferences and recalculated alternatives.
5. Switch to Marathi or Hindi, use microphone input if supported, and play an AI response aloud.
6. Open Accessibility gaps to show ramp, lighting and frequency indicators; submit feedback and explain it is saved locally.
7. Close with the privacy drawer and explain Gemini key stays server-side and local fallback prevents API-rate-limit demo failure.

## Deployment
Deploy the frontend and Express API as services that share the `/api` origin (or configure a Vite/API proxy and update `fetch` base URL). Set `GEMINI_API_KEY`, `GEMINI_MODEL`, and `PORT` as server environment variables. Do not commit `.env`.
