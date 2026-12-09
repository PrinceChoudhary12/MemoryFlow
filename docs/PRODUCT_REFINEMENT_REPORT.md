# MemoryFlow refinement release candidate

Baseline `8b2b11f2a512890bd0b65ce0c92e95deaf1a038e`. Candidate is local and awaits explicit release approval. See the [issue register](PRODUCT_REFINEMENT_AUDIT.md) for evidence, severity, and regression risk.

## Before and after

| Area | Baseline | Candidate and verification | Remaining limits |
| --- | --- | --- | --- |
| Design and navigation | Promotional dashboard, repeated versions and status chips, translucent surfaces, inconsistent lab headings | Direct lab list, shared headings and surfaces, simplified navigation and forms. Compared 56 full-page captures across 14 views at desktop and mobile sizes. | Four existing theme palettes remain. The chart library and internal lab visualization styles are retained. |
| Usability | Fixed dashboard cards resembled live metrics. Presets and session results shared the initial Analytics view without an explicit empty state. | Dashboard counts processed events from the latest engine-backed report per lab. Empty sessions and preset workloads are labeled explicitly. Guest entry appears above the module list on the mobile landing page. | A reset or a new lab run can replace that lab’s latest snapshot. |
| Education and correctness | LRU copy conflated past-reference heuristics with an offline optimum. A cold scan was labeled thrashing. Empty EAT values could appear as sample results. | Known three-frame trace produces FIFO 15, LRU 12, and Optimal 9 faults. Exact EAT checks cover hits, faults and writebacks. Paging, segmentation, replacement, VM and allocation assertions still pass. | These are simplified models. No compaction, cross-session analytics, or full hardware protection model. |
| Maintainability | Eager dashboard/account screens, mixed provider and hook exports, recurring Belady analysis during playback, unused placeholder | Lazy feature imports, clean lint, trace-keyed Belady analysis, guarded engine frame counts, one lab title component. No dependency changes. | The Recharts payload remains deferred and substantial. Large account and analytics forms retain their existing control boundaries. |
| Accessibility | Labels, keyboard handling, contrast and axe checks passed at baseline. A segmentation size test could sample a transition mid-frame. | Previous checks pass, with new 360 px and reduced-motion coverage. Widths tested are 320, 360, 390, 768, 1024 and 1440 px. Segmentation waits for the same expected size and tolerance. | Automated checks and visual review do not establish full WCAG 2.2 AA conformance. A comprehensive assistive-technology audit was outside the verified checks. |
| Authentication | Optional Supabase auth was deployed. Live email verification remained pending. | Account form simplified, mode switches cannot race submissions, and existing synthetic login, registration, recovery, profile and session checks pass. Public Supabase settings returned 200 and still report auto-confirmation. | Private redirect allowlist and live signup, confirmation, email delivery, and password recovery require dashboard or test-mailbox evidence. |
| Security and release | Dual-platform CSP, auth destination validation, CI checks and verification file | Both auth-required builds pass, 39 Pages files validate, the ownership file matches, and npm reported zero known vulnerabilities. No security header, environment, hosting configuration or dependency changes. | Google clearance is unconfirmed. The last observed Vercel deployment was CLI-triggered; Git-triggered production and preview have not been demonstrated. |
| Documentation | Badge-heavy README and an outdated milestone summary looked current. | README documents actual routing, auth, tests, lab scope and boot commands. Historical status is labeled and existing security and rollback docs are preserved. | Production verification of the candidate follows approval. |

## Verification

- **120 unit tests**, up from 117, and **29 browser tests**, up from 26. TypeScript compilation, lint, both production builds, targeted secret and artifact checks, and diff validation passed.
- Browser checks included every application view, all five simulators, session analytics, benchmarks and exports, keyboard focus, theme contrast, reduced motion, viewport overflow, synthetic auth and axe. A newly named VM preset made the old partial **Access** selector ambiguous. The corrected test targets the submit button by exact name and still asserts the expected residency, writeback and EAT results.
- Screenshots cover the landing page, dashboard, five labs, Analytics, sign-in, profile, About, Privacy, Terms and Support. The profile uses synthetic account data.

## Replacement verification fixture

With three initially empty frames, run the following reference string from the first entry to the last.

```text
7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1
```

| Policy | Page faults | Hits |
| --- | ---: | ---: |
| FIFO | 15 | 5 |
| LRU | 12 | 8 |
| Optimal | 9 | 11 |

Optimal uses the future references in this fixed trace to compute a lower bound. FIFO and LRU process references online.

## Performance

| Root build asset | Baseline | Candidate |
| --- | ---: | ---: |
| Main JavaScript, minified | 511.96 kB | 457.67 kB |
| Main JavaScript, gzip | 144.31 kB | 131.63 kB |
| Main CSS, gzip | 10.88 kB | 10.25 kB |
| Deferred Analytics JavaScript, gzip | 109.92 kB | 110.02 kB |

The main JavaScript dropped about 10.6% minified and 8.8% gzip. The cold landing page loaded 512,687 encoded JavaScript bytes before and 466,639 after over uncompressed loopback HTTP. These figures include initial support chunks. Vite’s 500 kB warning no longer appears.

Five alternating cold Chromium samples per build and viewport used fresh browser contexts, reduced motion, blocked Google Fonts, and loopback servers on the same machine. Median desktop FCP/LCP was 20/44 ms for both builds. At 390 px it was 16/44 ms before and 16/40 ms after. Observed initial layout shift was zero in those samples. These are short laboratory measurements. The small paint-time differences do not establish a real-user speedup, and no production latency or interaction percentile was measured.

## Changed files

- **Documentation** · `README.md`, `PROJECT_STATUS.md`, `docs/PRODUCT_REFINEMENT_AUDIT.md`, `docs/PRODUCT_REFINEMENT_REPORT.md`
- **Shell and styling** · `src/App.tsx`, `src/index.css`, `src/components/layout/Header.tsx`, `src/components/layout/Footer.tsx`, `src/components/common/LabHeading.tsx`
- **Public and account views** · `src/pages/PublicPage.tsx`, `src/pages/AuthPage.tsx`, `src/pages/ProfilePage.tsx`, `src/pages/RecoveryPage.tsx`, `src/context/AuthContext.tsx`, `src/context/useAuth.ts`
- **Workspace, labs, and analytics** · `src/pages/Dashboard.tsx`, `src/pages/PagingPage.tsx`, `src/pages/SegmentationPage.tsx`, `src/pages/VirtualMemoryPage.tsx`, `src/pages/ReplacementPage.tsx`, `src/pages/AllocationPage.tsx`, `src/pages/AnalyticsPage.tsx`, `src/components/virtualMemory/EatMetricsCard.tsx`, `src/components/virtualMemory/virtualMemoryPresets.ts`
- **Replacement model** · `src/core/replacement/replacementEngine.ts`, `src/core/replacement/types.ts`
- **Tests** · `src/__tests__/replacement.optimal.test.ts`, `tests/browser/accessibility.spec.ts`, `tests/browser/responsive.spec.ts`, `tests/browser/simulation-visualizations.spec.ts`
- **Removed unused source** · `src/App.css`, `src/components/common/LabPlaceholder.tsx`

## Release and rollback

Proposed commit message:

```text
refactor(product): refine MemoryFlow workspaces and simulation guidance
```

After explicit approval, stage only the files above. Leave the untracked `src/pages/ProfilePage.tsx.` backup and ignored environment files out of the commit. Confirm the remote head still matches the expected baseline. Push to `origin/main`, monitor Vercel and the GitHub Pages workflow, and compare the deployed commit and artifacts. Verify the seven views and representative mobile layouts on the actual production aliases.

For a regression after rollout, restore the previous verified Vercel production deployment through the Vercel dashboard. If both hosts are affected, use an approved Git revert and let both pipelines rebuild. The GitHub Pages runbook also documents how to verify rollback and preserve the ownership file. [Production verification and rollback](PRODUCTION_VERIFICATION.md)
