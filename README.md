# MemoryFlow

MemoryFlow is an interactive operating systems lab created by Prince Choudhary for the Operating Systems CA2 course evaluation. Students can configure workloads, step through memory operations, and inspect the resulting tables, diagrams, and calculations. All labs and analytics are available to guests.

| View | What it models |
| --- | --- |
| Dashboard | Lab entry points, memory hierarchy context, and the latest captured operations in the current session |
| Paging | Page and offset calculation, page-to-frame mappings, and internal fragmentation |
| Segmentation | Base and limit checks, physical ranges, and invalid accesses |
| Virtual memory | Demand paging, residency, dirty writebacks, and modeled effective access time |
| Page replacement | FIFO and LRU traces, Belady’s anomaly, and a full-trace Optimal fault count |
| Dynamic allocation | First, best, and worst fit, partition splitting, deallocation, and adjacent free-block coalescing |
| Analytics | Latest snapshots from the five labs, deterministic preset comparisons, CSV and JSON exports, and printable reports |

The simulations are simplified models. Latency settings are inputs, and Optimal needs future references. MemoryFlow does not inspect the operating system of the device running it. Analytics snapshots stay in browser memory for the current application session. Exports let users save a copy. The four themes use CSS variables and the selected theme is stored in the browser.

## Local setup

Use Node.js 22 or later within the ranges supported by Vite and npm.

```sh
npm ci
npm run dev
```

Open [http://localhost:5173/](http://localhost:5173/). For optional sign-in, configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in an ignored `.env.local` file. Use the project’s browser publishable key. Guest access works when auth is unavailable.

React and TypeScript render the interface. The simulation engines live in `src/core`; the pages and components display their state. Supabase handles account operations. The labs do not send reference traces or simulation results to Supabase.

## Checks

```sh
npm run lint
npm test
npm run test:e2e
npm audit
node scripts/verify-security.mjs source
npm run build
npm run build -- --mode github-pages
node scripts/verify-security.mjs pages
git diff --check
```

The browser suite uses local production previews and synthetic authentication. It covers keyboard use, theme contrast, viewport fit, and simulation behavior. Use the intended Supabase project and browser key when validating real hosted artifacts.

## Deployment and security

[Vercel](https://memoryflow-sage.vercel.app/) uses the root path; [GitHub Pages](https://princechoudhary12.github.io/MemoryFlow/) uses `/MemoryFlow/`. The [release runbook](docs/PRODUCTION_VERIFICATION.md) documents build flags, callback URLs, production checks, and rollback. See [SECURITY.md](SECURITY.md) for reporting and [PROJECT_STATUS.md](PROJECT_STATUS.md) for historical milestones.

[MIT license](https://opensource.org/licenses/MIT) · [Prince Choudhary](https://github.com/PrinceChoudhary12)
