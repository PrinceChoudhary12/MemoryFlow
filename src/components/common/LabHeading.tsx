import { ArrowLeft } from 'lucide-react';

interface LabHeadingProps {
  title: string;
  description: string;
  onBack: () => void;
}

export function LabHeading({ title, description, onBack }: LabHeadingProps) {
  return (
    <header className="workspace-heading">
      <button type="button" onClick={onBack} className="mb-2 inline-flex min-h-10 items-center gap-2 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]">
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Back to overview
      </button>
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-1 max-w-3xl text-sm leading-6 text-[var(--color-text-muted)]">{description}</p>
    </header>
  );
}
