# Production verification and release

The GitHub Pages production baseline is reproducible from `155c269`. Candidate verification and the live rollout use separate evidence. The worktree includes an existing untracked `src/pages/ProfilePage.tsx.` backup. Leave it unstaged.

## Local release candidate results

| Check | Result |
| --- | --- |
| `npm run lint` | Passed with the existing React Fast Refresh export warning in AuthContext. |
| `npm test` | 117 passed. |
| `npm run test:e2e -- --workers=4` | 26 passed against production builds served on loopback. Auth used intercepted requests with synthetic credentials. |
| `npm audit` | Zero known vulnerabilities reported. |
| `npm run build` | Passed. |
| `MEMORYFLOW_REQUIRE_AUTH=1 npm run build -- --mode github-pages` | Passed. The main chunk exceeded Vite’s 500 kB warning threshold. |
| `git diff --check` | Passed. |
| `node scripts/verify-security.mjs source` | 121 tracked paths and 560 reachable Git objects inspected. |
| `node scripts/verify-security.mjs pages` | 29 candidate files validated and fingerprinted. Google verification matched the repository file byte-for-byte. |
| Chromium loopback replay | The deployed bytes and the candidate each made a synthetic login POST to the expected Supabase origin. The requests were intercepted. Candidate paging loaded without a reported CSP violation. |

## Release after explicit deployment approval

Verify access to the GitHub repository. The locally configured GitHub CLI credential did not validate during the initial inspection. The authenticated Supabase dashboard checks in the [remediation guide](SECURITY_REMEDIATION.md) should be completed before the release. GitHub Pages should use **GitHub Actions** as its publishing source and enforce HTTPS.

Run the following from the repository when approved. Pushing to `main` triggers the Pages workflow and is the deployment step. The pinned workflow logs the artifact SHA-256 inventory before upload.

```sh
git add -u
git add SECURITY.md docs/SECURITY_AUDIT.md docs/SECURITY_REMEDIATION.md docs/PRODUCTION_VERIFICATION.md scripts/verify-security.mjs src/lib/authConfig.ts src/pages/PublicPage.tsx src/pages/RecoveryPage.tsx src/__tests__/authConfig.test.ts tests/browser/auth.spec.ts
git diff --cached --check
git diff --cached --stat
git commit -m "Harden MemoryFlow authentication and Pages release"
git rev-parse HEAD
git push origin main
gh run list --workflow deploy-pages.yml --branch main --limit 5
gh run watch RUN_ID --exit-status
```

If an approved commit is already on `main` and needs a new workflow run, use `gh workflow run deploy-pages.yml --ref main`. Record the commit, run ID, and stable asset hashes.

## Verify the live rollout

1. Confirm the deployed commit matches the approved candidate and the Pages workflow passed. From a separate client, fetch the HTTPS root, referenced CSS and JS, favicon and Google verification file. Compare bytes with the workflow’s SHA-256 inventory. Confirm the verification file returns HTTP 200 and matches `public/googlec66dc41588e5636f.html` exactly.
2. Check HTTPS, final URLs, referrer metadata, and CSP in the delivered HTML. Use a clean browser profile with Safe Browsing enabled. Record any warning as an observed result. Use static fetches and Search Console URL Inspection if a browser blocks the site.
3. Open the public pages, enter guest labs and check all five modules plus analytics. Verify account routes and profile remain separate. Review DevTools network origins and CSP violations without recording request bodies or tokens.
4. With an approved test account, exercise registration, confirmation, invalid and valid login, refresh, profile update, device logout, password recovery including reload, and rejection of an expired or reused link. Verify that account requests use the intended Supabase project over HTTPS. Redact query strings and fragments when recording results.
5. In Search Console, review property ownership and authorized users, the issue date, any newly supplied samples, and live URL Inspection results. Keep the Google determination open until Search Console reports its decision.

## Rollback

If a regression warrants rollback, stop the rollout and record symptoms, hashes and run IDs. After approval, prefer a revert commit over force-pushing. Before using this path, establish whether returning to the credential-first baseline would reintroduce the incident risk. For a security regression, prefer a forward fix or a freshly reviewed public-only release if available. This procedure restores code and leaves Supabase data intact.

```sh
git revert APPROVED_RELEASE_SHA
git push origin main
gh run list --workflow deploy-pages.yml --branch main --limit 5
gh run watch ROLLBACK_RUN_ID --exit-status
```

Recheck live hashes, Google verification and user-facing behavior after rollback.

## Google Search Console review draft

Use this draft only after filling in the production verification fields and reviewing the current issue details. Submit only with explicit approval.

> Google Search Console reported one Deceptive pages issue for MemoryFlow. No sample URLs were provided when we began the investigation. MemoryFlow is an independent educational application for studying operating system memory management.
>
> We reviewed the repository and authentication changes, inspected the served HTML and its referenced scripts, styles and static assets, and rebuilt the source revision for comparison. All 29 files in that baseline build matched the public deployment byte-for-byte. Requests with different user agents and referrers returned the same HTML. We did not identify credential capture outside our configured Supabase Auth project or locate deceptive content in the inspected artifact. The original trigger remains unknown.
>
> The previous root opened on an account form, policy labels did not link to pages, and password recovery did not offer a dedicated reset screen. In release [SHA and date], we added a public overview, guest access to simulations, privacy and terms pages, an explicit explanation of Supabase account processing, and a dedicated password reset flow. The release also restricts authentication configuration and fetch redirects and adds a browser content security policy and referrer policy.
>
> We confirmed [live asset match and verification file result], [guest and public navigation results], and [live test-account authentication and network results]. We request a re-evaluation of the currently deployed site.

Open the verified property in [Google Search Console](https://search.google.com/search-console), select **Security & Manual Actions → Security issues**, and open **Deceptive pages**. After confirming the evidence, choose **Request Review**, describe the fixes and observed results, and record the submission confirmation. Wait for the decision before making another request. [Google review guidance](https://support.google.com/webmasters/answer/9044101) · [Google social engineering guidance](https://developers.google.com/search/docs/monitor-debug/security/social-engineering)

## Incident response and periodic maintenance

- On a warning or suspicious change, record the report date, affected URLs, redirect chain, artifact hashes and deployment IDs. Retain relevant logs in a restricted location without credentials. Review new Search Console owners, GitHub actors, recent runs and Supabase events.
- If evidence shows credential exposure or unauthorized deployment, contain using the affected service’s access controls and rotate the affected credentials with approval. Preserve an audit trail and coordinate session revocation or user communication if warranted by confirmed impact.
- Before each release, review dependency advisories, verify full-SHA action pins, run browser and algorithm tests, validate artifact paths and compare production hashes after deployment.
- Monthly, review Search Console and Supabase Auth events, session and abuse settings, deployment access, exposed RLS and storage access, and the private reporting link. Review GitHub native secret scanning and push protection in repository settings alongside the CI scanner.

## Vercel hosting

Vercel builds the repository root with its Vite preset, `npm ci`, and `MEMORYFLOW_REQUIRE_AUTH=1 npm run build`. It serves `dist` at `/`. GitHub Pages continues to use `npm run build -- --mode github-pages` and `/MemoryFlow/`. The repository is [PrinceChoudhary12/MemoryFlow](https://github.com/PrinceChoudhary12/MemoryFlow). Query routes and authentication callback fragments resolve through the root HTML, so no rewrite is required.

1. Sign in with the official Vercel CLI using `npx --yes vercel@68.9.0 login`. Check for an existing MemoryFlow project in the intended scope before linking or creating one. Confirm the scope is eligible for Hobby and that no paid resources will be enabled.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in Preview and Production. Use the existing browser publishable key and the approved Supabase project. The hosted build fails if configuration is missing, the project origin differs, or the key is unsuitable for a browser.
3. Deploy a preview using the CLI without the `--prod` flag. Verify the asset manifest, response headers, guest dashboard and all labs, public query routes, responsive layouts, and that sign-in targets the intended Supabase origin. If preview protection is enabled, use the normal authorized Vercel access flow. Record the preview URL and host response results. If Vercel requires a Production deployment to initialize a new project, run `vercel pull --environment=preview` and `vercel build` locally, validate the generated output, and obtain an explicit exception to the hosted-preview gate before publishing.
4. After release approval, connect the repository with `main` as the production branch, and publish the reviewed commit. A connected project can deploy automatically when `main` updates. Verify the Vercel deployment records the intended commit and record the actual production URL. Verify the GitHub Pages workflow separately.
5. In **Supabase → Authentication → URL Configuration**, add the actual Vercel production URL with a trailing slash and the same URL with `?recovery=1`. Preserve existing GitHub Pages and local entries. Add exact preview callbacks only if needed for an authorized email test. Keep the existing Site URL until the new production host is verified and a canonical-site change is approved.
6. Verify production with the procedure above, using the Vercel deployment output and its assigned URL. Inspect the HTML response for CSP, frame protection, referrer policy, content-type protection, and permissions policy. Exercise signup, confirmation, recovery, profile, and logout with a designated test account when email delivery is available. Review Vercel deployments and Supabase Auth logs for unexpected activity.

If the build fails on authentication configuration, verify both variable names and their Preview or Production scope, then redeploy. If a mailbox callback lands at the previous host, check the exact requested URL and the Supabase email template before changing the Site URL. If a release fails after publication, use **Deployments** in Vercel to find the previous verified production deployment and use **Instant Rollback** once approved. Confirm the active alias and re-run the smoke checks. The GitHub Pages rollback remains independent.
