# Frontend (RFM Dashboard)

React 18 + Vite frontend that renders the RFM analytics experience: filters, visualizations, CSV export, and navigation.

## Quick start

```bash
cd frontend
npm install
npm run dev    # start Vite dev server
npm run build  # production build
npm test       # vitest tests
```

## Linting & formatting

From `frontend`:

```bash
npx eslint src --ext .ts,.tsx
npx prettier --check .
```

Repo also has `linter/frontend.sh` that runs Prettier then ESLint.

## Key components

- `src/App.tsx` – App shell with router, navbar, and homepage content.
- `src/components/Navbar.tsx` – Top navigation (`Home`, `Visuals`).
- `src/components/Visuals.tsx` – Main analytics page:
  - Fetches RFM data (`/api/rfm/customers?size=5000` or `/api/rfm/calculate` for country).
  - Unified filter bar (country, segment, monetary threshold, min frequency, max recency, Top N, CSV export button, refresh).
  - Scatter/Bubble chart (Recharts) with median lines, brush zoom, tooltips, and segment colors.
  - Segment distribution bar chart (Plotly) with percentages and shared colors.
  - CSV export (compact) via `RFMExport`.
- `src/exportcsv.tsx` – CSV export component (standalone or compact).

## Tests

Run vitest in `frontend`:

```bash
npm test
```

Notable test files:

- `src/App.test.tsx` – Basic routing and homepage smoke checks.
- `src/components/Navbar.test.tsx` – Navbar links.
- `src/components/Visuals.test.tsx` – Data loading UI and controls.
- `src/exportcsv.test.tsx` – Export button + counts.

## API endpoints (frontend expectations)

- `GET /api/rfm/countries` – list of country strings.
- `GET /api/rfm/customers?size=5000` – unfiltered customers.
- `POST /api/rfm/calculate?size=5000` – filtered customers (body includes `country` when selected).

## Styling notes

Inline styles for simplicity; charts rely on Recharts and Plotly. Segment colors defined in `Visuals.tsx` under `SEGMENT_COLORS` and reused across charts. Buttons/labels sized up for readability.\*\*\*
