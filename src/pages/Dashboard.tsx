import { ArrowRight } from 'lucide-react';
import type { NavModule } from '../components/layout/Header';
import type { AnalyticsReports } from '../context/AnalyticsContext';

const labs = [
  { id: 'paging', title: 'Paging', description: 'Split a logical address into a page number and offset, then locate its physical frame.' },
  { id: 'segmentation', title: 'Segmentation', description: 'Translate a segment and offset using base and limit checks.' },
  { id: 'virtual-memory', title: 'Virtual memory', description: 'Trace page faults, evictions, dirty writebacks, and their effect on access time.' },
  { id: 'replacement', title: 'Page replacement', description: 'Run FIFO and LRU on the same reference string and inspect Belady’s anomaly.' },
  { id: 'allocation', title: 'Dynamic allocation', description: 'Compare first, best, and worst fit as requests split free blocks and deallocation joins adjacent holes.' },
] as const;

interface DashboardProps {
  onNavigate: (module: NavModule) => void;
  reports: AnalyticsReports;
}

export function Dashboard({ onNavigate, reports }: DashboardProps) {
  const activeReports = Object.values(reports).filter((report) => report.workload.processedCount > 0);

  return (
    <div className="space-y-8">
      <header className="workspace-heading">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Dynamic Memory Management Visualizer &amp; Laboratory</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--color-text-muted)]">
          Configure a workload, step through its memory operations, and compare the results.
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
        <section aria-labelledby="workspace-labs" className="surface-panel overflow-hidden rounded-lg">
          <h2 id="workspace-labs" className="border-b border-[var(--color-border-subtle)] px-4 py-3 text-base font-semibold">Simulation labs</h2>
          <ul className="divide-y divide-[var(--color-border-subtle)]">
            {labs.map((lab) => (
              <li key={lab.id}>
                <button type="button" onClick={() => onNavigate(lab.id)} className="group flex w-full items-center justify-between gap-4 px-4 py-4 text-left hover:bg-[var(--color-bg-surface-elevated)] focus-visible:outline-offset-[-3px]">
                  <span>
                    <span className="block text-sm font-semibold">{lab.title}</span>
                    <span className="mt-1 block text-sm leading-5 text-[var(--color-text-muted)]">{lab.description}</span>
                  </span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--color-text-muted)] group-hover:text-[var(--color-accent-primary)]" />
                </button>
              </li>
            ))}
          </ul>
        </section>

        <aside className="space-y-4">
          <section className="surface-panel rounded-lg p-4" aria-labelledby="workspace-activity">
            <h2 id="workspace-activity" className="text-base font-semibold">Current session</h2>
            {activeReports.length > 0 ? (
              <ul className="mt-3 space-y-2 text-sm text-[var(--color-text-muted)]">
                {activeReports.map((report) => (
                  <li key={report.labId}>{report.labName} · {report.workload.processedCount} processed</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm leading-5 text-[var(--color-text-muted)]">No operations have been recorded. Run or step through a lab to capture results.</p>
            )}
            <button type="button" onClick={() => onNavigate('analytics')} className="mt-3 min-h-10 text-sm font-medium text-[var(--color-accent-primary)] underline underline-offset-4">Open Analytics</button>
          </section>

          <details id="topology" className="surface-panel rounded-lg p-4">
            <summary className="cursor-pointer text-sm font-semibold">Memory hierarchy</summary>
            <p className="mt-2 text-sm leading-5 text-[var(--color-text-muted)]">
              Registers and caches sit closest to the CPU. These labs model physical RAM, and the Virtual Memory Lab adds a backing store for pages that are not resident.
            </p>
          </details>
        </aside>
      </div>
    </div>
  );
}
