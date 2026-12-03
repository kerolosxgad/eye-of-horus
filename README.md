# Eye of Horus

A live 3D map of the satellites and space debris orbiting Earth. Spin the globe, hover any of roughly 20,000 tracked objects, click one for its orbit and details, and filter the sky by owner, type, launch year and orbit.

**[eye-of-hours.vercel.app](https://eye-of-hours.vercel.app/)**

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Refresh snapshot](https://github.com/kerolosxgad/eye-of-hours/actions/workflows/refresh-snapshot.yml/badge.svg)](https://github.com/kerolosxgad/eye-of-hours/actions/workflows/refresh-snapshot.yml)

Eye of Horus started in 2019 as a NASA Space Apps Challenge project ("Set your sights high"). Version 2 is a complete rebuild with live orbital data and a modern stack.

## Features

- **Live orbits.** Current elements for every active satellite, plus the Fengyun-1C, Cosmos 2251 and Iridium 33 debris clouds, downloaded from [CelesTrak](https://celestrak.org).
- **Real-time motion.** SGP4 runs in a Web Worker every second, and the GPU moves each object smoothly in between.
- **A living Earth.** The day/night terminator, city lights and sun glint follow the real Sun, drawn with three.js.
- **Details on demand.** Click any object for its live altitude and speed, its catalog data and its full orbit.
- **Search.** Find objects by name, NORAD ID or COSPAR ID.
- **Filters and presets.** Filter by owner, type, launch year, period, inclination, apogee and perigee. Presets cover constellations (GPS, GLONASS, Galileo, BeiDou, Starlink, OneWeb, weather, Earth observation, space stations) and orbit classes (LEO, MEO, geosynchronous, geostationary, HEO).
- **Works anywhere.** The layout adapts to phones, and the app can be installed as a PWA.

## Data

At startup the browser downloads orbital elements (GP/OMM) and catalog data (SATCAT) from CelesTrak and caches them in IndexedDB for two hours. That matches CelesTrak's update cycle and its request that clients not download unchanged data more often.

If CelesTrak can't be reached, the app falls back to the last cached copy. Failing that, it uses the bundled snapshot in `public/data/snapshot.json` and shows a badge with the snapshot's date. The snapshot also carries the constellation preset lists, so presets work offline.

A [GitHub Actions workflow](.github/workflows/refresh-snapshot.yml) refreshes the snapshot every day and commits it to `master`, which triggers a new Vercel deployment. To refresh it by hand:

```bash
npm run snapshot
```

## Development

Requires Node 22.18 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (Vitest)
npm run typecheck
npm run build      # production build in dist/
npm run preview    # serve the production build
```

## Deployment

The site is deployed on [Vercel](https://vercel.com) from the `master` branch, and every pull request gets a preview deployment. `vercel.json` sets the build (`npm run build`, output in `dist/`) and the cache headers.

## Stack

[Vite](https://vite.dev), [React](https://react.dev), TypeScript, [three.js](https://threejs.org) with [@react-three/fiber](https://r3f.docs.pmnd.rs) and drei, and [satellite.js](https://github.com/shashwatak/satellite-js). The Earth textures come from the [three.js examples](https://github.com/mrdoob/three.js/tree/dev/examples/textures/planets) (MIT).

## Credits

Made by [Kerolos Gad](https://github.com/kerolosxgad/). Orbital data courtesy of [CelesTrak](https://celestrak.org) (Dr. T.S. Kelso).

## License

[MIT](LICENSE) © 2019–2026 Kerolos Gad
