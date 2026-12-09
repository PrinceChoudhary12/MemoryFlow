const sections = {
  about: 'About MemoryFlow',
  privacy: 'Privacy Policy',
  terms: 'Terms of Service',
  contact: 'Contact and Support',
} as const;

export type PublicSection = keyof typeof sections;

export function PublicLinks() {
  return (
    <nav aria-label="Project information" className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm">
      {Object.entries(sections).map(([key, title]) => (
        <a key={key} className="underline underline-offset-4" href={`?view=${key}`}>{title}</a>
      ))}
    </nav>
  );
}

export function PublicPage({ section, onGuest }: { section?: PublicSection; onGuest: () => void }) {
  const actions = (
    <div className="flex flex-wrap items-center gap-5">
      <button type="button" onClick={onGuest} className="rounded-xl bg-[var(--color-accent-primary)] px-5 py-3 font-bold text-[var(--color-accent-contrast)]">Explore labs as a guest</button>
      <a className="underline underline-offset-4" href="?view=account">Sign in or create an account</a>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-bg-base)] text-[var(--color-text-main)]">
      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-5 py-12 sm:px-8 sm:py-20">
        {section && <a className="underline" href={import.meta.env.BASE_URL}>MemoryFlow home</a>}
        <h1 className="text-3xl font-semibold tracking-tight">{section ? sections[section] : 'MemoryFlow'}</h1>
        <div className="space-y-4 leading-relaxed text-[var(--color-text-muted)]">
          {(!section || section === 'about') && (
            <>
              <p>MemoryFlow is an independent operating systems lab for computer science students. Use the simulations to inspect address translation, page replacement, and memory allocation.</p>
              {!section && actions}
              <ul className="grid gap-3 sm:grid-cols-2">
                {['Paging and address translation', 'Segmentation and memory protection', 'Virtual memory and demand paging', 'FIFO and LRU page replacement', 'Dynamic memory allocation', 'Simulation analytics and benchmarks'].map((module) => (
                  <li key={module} className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-4 py-3">{module}</li>
                ))}
              </ul>
              <p>All labs and analytics are available without an account. Supabase Auth handles optional accounts and password recovery.</p>
              <p>Learn about <a className="underline" href="?view=privacy">account data and privacy</a>, or <a className="underline" href="?view=contact">contact the maintainer</a>.</p>
            </>
          )}
          {section === 'privacy' && (
            <>
              <p>If you register, MemoryFlow sends your display name, email address, and account password to Supabase Auth. Supabase stores your account metadata and password hash and processes authentication, email confirmation, and password recovery.</p>
              <p>Your browser stores authentication session tokens to keep you signed in. Sign out on shared devices. The browser also stores your theme preference. Simulations and their analytics run locally in the browser, and files you export are saved to your device.</p>
              <p>MemoryFlow uses GitHub Pages and Vercel for hosting. The host serving your visit and Supabase receive the connection information needed to serve pages or account requests. The site loads typefaces from Google Fonts, which receives connection information when the browser requests those files. MemoryFlow sends account credentials to Supabase Auth.</p>
              <p>Use <a className="underline" href="?view=contact">Contact and Support</a> for account data requests. Share account details only through a private channel arranged with the maintainer.</p>
            </>
          )}
          {section === 'terms' && (
            <>
              <p>MemoryFlow is an educational simulator. Its outputs model operating system behavior for learning and may simplify how a real system works.</p>
              <p>Use the service lawfully and respect other users. Keep your credentials private and avoid submitting sensitive data in simulations, exported reports, or public support requests.</p>
              <p>See the <a className="underline" href="?view=privacy">Privacy Policy</a> for how account data is handled.</p>
            </>
          )}
          {section === 'contact' && (
            <>
              <p>Prince Choudhary maintains MemoryFlow. Use the <a className="underline" href="https://github.com/PrinceChoudhary12/MemoryFlow/issues">GitHub issue tracker</a> for general questions and bug reports. Issues are public, so leave out account details, credentials, and private data.</p>
              <p>For security concerns, use the repository’s <a className="underline" href="https://github.com/PrinceChoudhary12/MemoryFlow/security">Security page</a> and follow its private reporting instructions.</p>
            </>
          )}
        </div>
        {section && actions}
      </main>
      <footer className="border-t border-[var(--color-border-medium)] p-6"><PublicLinks /></footer>
    </div>
  );
}
