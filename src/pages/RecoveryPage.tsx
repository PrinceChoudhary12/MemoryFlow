import { useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { passwordHelp } from '../lib/authConfig';

export function RecoveryPage() {
  const { updatePassword, finishRecovery, signOut } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const inputClass = 'block w-full rounded-lg border border-[var(--color-border-medium)] bg-[var(--color-bg-surface)] p-3';

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (password !== confirmation) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result = await updatePassword(password);
      if (result.error) setError(result.error);
      else finishRecovery();
    } catch {
      setError('Unable to update your password. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    setBusy(true);
    try {
      const result = await signOut();
      if (result.error) setError(result.error);
      else finishRecovery();
    } catch {
      setError('Unable to sign out. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-lg space-y-5 px-5 py-12 text-[var(--color-text-main)]">
      <h1 className="text-3xl font-bold">Reset your MemoryFlow password</h1>
      <p id="recovery-help">{passwordHelp}</p>
      <form onSubmit={submit} className="space-y-4">
        <label className="block">New password
          <input type="password" autoComplete="new-password" required aria-describedby="recovery-help" className={inputClass} value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>
        <label className="block">Confirm new password
          <input type="password" autoComplete="new-password" required className={inputClass} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
        </label>
        <div className="flex flex-wrap gap-4">
          <button type="submit" disabled={busy} className="rounded-lg bg-[var(--color-accent-primary)] px-4 py-2 font-bold text-[var(--color-accent-contrast)]">{busy ? 'Please wait…' : 'Save new password'}</button>
          <button type="button" disabled={busy} className="underline" onClick={() => void cancel()}>Cancel and sign out</button>
        </div>
        {error && <p role="alert" className="text-[var(--color-status-danger)]">{error}</p>}
      </form>
    </main>
  );
}
