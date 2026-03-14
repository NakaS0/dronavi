# Google Maps API Key Setup

1. Open Google Cloud Console.
2. Create or select your project.
3. Enable billing for the project.
4. Open `APIs & Services` -> `Library`.
5. Enable `Directions API (Legacy)`.
6. Open `APIs & Services` -> `Credentials`.
7. Click `Create credentials` -> `API key`.
8. Restrict the key to `Directions API (Legacy)`.
9. Copy `.env.example` to `.env`.
10. Set `GOOGLE_MAPS_API_KEY` in `.env`.

Example `.env`:

```env
GOOGLE_MAPS_API_KEY=AIza...
```

## TypeScript UI build

1. Install Node.js 20 LTS or newer.
2. Run `npm install`.
3. Run `build_frontend.bat` once to compile TypeScript.
4. Run `watch_frontend.bat` while editing UI files.

TypeScript source:

- `static/planner/ts/map.ts`

Compiled output:

- `static/planner/js/map.js`
