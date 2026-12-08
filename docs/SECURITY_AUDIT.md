# Security audit

## Scope and evidence

The supplied Google Search Console report lists one **Deceptive pages** issue and provides no sample URLs. The property was reported as verified. Google’s original trigger remains undetermined. A public HTTP 200 and a clean npm audit do not establish Google’s classification or rule out historic problems. The public Transparency Report endpoint responded, but its undocumented fields did not provide a reliable classification for this report. [Google Security Issues report guidance](https://support.google.com/webmasters/answer/9044101)

The audit covered tracked source and history, focusing on authentication, browser storage, application-controlled render and network entry points, outbound links, exported simulation reports, Vite output, package lockfile and build workflows. The authentication introduction was `8590867`, Pages configuration followed in `43b4eb7`, and Google ownership verification was added in `155c269`.

The production root returned HTTPS 200 with HSTS from GitHub at inspection time. Direct, mobile-with-Google-referrer, and Googlebot-with-Google-referrer requests returned the same HTML digest and final URL. The fetched main JS, the lazy-loaded JS and CSS assets, favicon, verification HTML, and index were compared against a clean rebuild. All 29 files matched byte-for-byte. The production Google file also matched the tracked file. `155c269` was used as the reproducible baseline.

The deployed HTML loads same-origin scripts and styles plus Google Fonts CSS and font resources. Application-controlled authentication submits through Supabase Auth. The deployed JS contained one configured Supabase project origin, matching the local rebuild. Inspection found no credential destination apart from that project in application code and no evidence of injected code, unexpected redirects or downloads, deceptive embedded content, or impersonation in the inspected artifact. User-initiated analytics exports are local downloads. The route tests exercise requests with synthetic credentials. Live authentication with a real account requires a separate production smoke test.

The baseline lockfile audit reported zero known vulnerabilities. GitHub’s public API resolved all five pinned action commits and showed successful runs for the three audited authentication and verification commits. The targeted secret scan covered tracked paths, Git objects reachable from local refs, and the candidate Pages output. It detects common credential patterns and service-role JWTs. It cannot identify every secret format or examine deleted remote-only refs and logs. Supabase publishable keys and legacy anon keys are intended for browsers, subject to appropriate project permissions.

## Findings

| Severity | Status | Evidence and significance |
| --- | --- | --- |
| Medium | Confirmed | The public root displayed an account wall. Policy names on the registration form were plain text and confirmation implied a particular email provider. These were transparency gaps. |
| Medium | Confirmed | The recovery email led to the same app entry and an accepted recovery session went to the dashboard without prompting for a new password. |
| Medium | Confirmed | The frontend accepted the configured URL and key without checking that they represented the expected Pages project and a browser-safe key. No evidence that the deployed build contained a privileged key or used an unintended project. |
| Medium | Confirmed | The Pages shell lacked an application CSP and explicit referrer policy. Supabase tokens are accessible to same-origin JavaScript by design. This places importance on script integrity and every site under the same GitHub Pages origin. No XSS was identified in the inspected application render paths. |
| Low | Confirmed | A cosmetic Remember me control conflicted with persistent SDK sessions, password requirements had an out-of-range score label, caught auth errors were logged, and missing auth configuration stopped startup. |
| Low | Confirmed | The deployment workflow used full action SHAs and narrowly scoped deployment permissions. It lacked browser tests, dependency audit and targeted secret checks as release gates. |
| Unrated | Hypothesis | A credential-first homepage with limited public context could have contributed to the reported classification. The investigation did not establish causation. |
| Unrated | Unverified | Google’s first detection, authenticated Search Console details and ownership, historical deployment behavior, origin-wide content outside this repository, live account email flows, and Supabase dashboard protections. |

No confirmed critical or high-severity vulnerability was found in the audited material. Dashboard policies and unauthorized historical changes remain separate verification tasks. The public sources establish what was served during the inspection window.
