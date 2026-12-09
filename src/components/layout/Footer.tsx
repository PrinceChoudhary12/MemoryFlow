import { PublicLinks } from '../../pages/PublicPage';

export function Footer() {
  return (
    <footer className="border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-4 py-5 text-[var(--color-text-muted)]">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 sm:flex-row">
        <p className="text-sm">MemoryFlow · Prince Choudhary</p>
        <PublicLinks />
      </div>
    </footer>
  );
}
