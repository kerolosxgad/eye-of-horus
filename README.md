# Eye of Horus

A live 3D map of the satellites and space debris orbiting Earth. Spin the globe, hover any of roughly 20,000 tracked objects, click one for its orbit and details, and filter the sky by owner, type, launch year and orbit.

**[eye-of-hours.vercel.app](https://eye-of-horus.kerolosxgad.com/)**

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![NASA Space Apps 2019](https://img.shields.io/badge/NASA%20Space%20Apps-2019-0b3d91.svg)](https://www.spaceappschallenge.org/)
[![GitHub Arctic Code Vault](https://img.shields.io/badge/GitHub-Arctic%20Code%20Vault-5fb3e6.svg)](https://archiveprogram.github.com/arctic-vault/)
[![Refresh snapshot](https://github.com/kerolosxgad/eye-of-hours/actions/workflows/refresh-snapshot.yml/badge.svg)](https://github.com/kerolosxgad/eye-of-hours/actions/workflows/refresh-snapshot.yml)

## History

Eye of Horus was built for the **[NASA Space Apps Challenge 2019](https://www.spaceappschallenge.org/)**, in answer to the "Set your sights high" challenge. The brief was an interactive 3D map of Earth, its satellites and space debris that anyone could explore and learn from.

In 2020 the original code was preserved in the **[GitHub Arctic Code Vault](https://archiveprogram.github.com/arctic-vault/)**: the GitHub Archive Program's 1,000-year archive of open-source software, stored deep in the Arctic permafrost in Svalbard, Norway.

Version 2 (2026) is a complete rebuild. It keeps the original idea and adds live orbital data and a modern stack. The original 2019 code is in the repository history and in the archived snapshot.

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
