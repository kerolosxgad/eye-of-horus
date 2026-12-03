# Eye of Horus

A live 3D map of the satellites and space debris orbiting Earth. Spin the globe, hover any of roughly 20,000 tracked objects, click one for its orbit and details, and filter the sky by owner, type, launch year and orbit.

**[eye-of-horus.netlify.app](https://eye-of-horus.netlify.app/)**

[![Netlify Status](https://api.netlify.com/api/v1/badges/1472197a-e391-4461-92f8-b4866acb959f/deploy-status)](https://app.netlify.com/sites/eye-of-horus/deploys)

## Features

- Current orbits for every active satellite, plus the Fengyun-1C, Cosmos 2251 and Iridium 33 debris clouds, downloaded live from [CelesTrak](https://celestrak.org).
- Positions computed with SGP4 in a Web Worker every second and moved smoothly on the GPU in between.
- An Earth with a real-time day/night terminator, city lights and sun glint, drawn with three.js.
- Click any object for its live altitude and speed, its catalog data and its full orbit.
- Search by name, NORAD ID or COSPAR ID.
- Presets for constellations (GPS, GLONASS, Galileo, BeiDou, Starlink, OneWeb, weather, Earth observation, space stations) and orbit classes (LEO, MEO, geosynchronous, geostationary, HEO).
- Installable as an app (PWA) on phones and desktops.

## Data

At startup the browser downloads orbital elements (GP/OMM) and catalog data (SATCAT) from CelesTrak and caches them in IndexedDB for two hours. That matches CelesTrak's update cycle and its request that clients not download unchanged data more often.

If CelesTrak can't be reached, the app uses the last cached copy. Failing that, it uses the bundled snapshot in `public/data/snapshot.json` and shows a badge with the snapshot's date. To refresh the snapshot:

```bash
npm run snapshot
```

## Development

Requires Node 22 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (Vitest)
npm run typecheck
npm run build      # production build in dist/
npm run preview    # serve the production build
```

Netlify builds from `netlify.toml` (`npm run build`, publishing `dist/`).

## Stack

Vite, React, TypeScript, three.js with @react-three/fiber and drei, and satellite.js. Earth textures come from the [three.js examples](https://github.com/mrdoob/three.js/tree/dev/examples/textures/planets) (MIT).

## Credits

Made by [Kerolos Gad](https://github.com/kerolosxgad/). Orbital data courtesy of [CelesTrak](https://celestrak.org) (Dr. T.S. Kelso).

Licensed under the Apache License 2.0. See [LICENSE](LICENSE).
