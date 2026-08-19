# Student Distributions in D3 + React

A small dashboard showing where students come from: a sorted bar chart and a
rotating globe, both colored by student count off the same scale and
cross-highlighted on hover.

- Bars: SVG rendered by React, scales computed by D3.
- Globe: `d3-geoOrthographic` projection, animated rotation via
  `requestAnimationFrame`, paused on hover. Country geometry comes from
  `world-atlas` (TopoJSON) via `topojson-client`.

## Development

```bash
npm install
npm run dev
```

## Other scripts

```bash
npm run build    # production build to dist/
npm run preview  # preview the production build locally
npm run lint     # oxlint
npm run deploy   # build and publish dist/ to GitHub Pages
```

## Data

Student counts by country live inline in `src/App.jsx`. Update the `data`
array there to change what's plotted.
