
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { AuthError, Session, User } from '@supabase/supabase-js';
import { passwordHelp, passwordRequirements } from '../lib/authConfig';
import { supabase } from '../lib/supabase';

interface AuthResult {
  error: string | null;
  needsEmailConfirmation?: boolean;
}

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  configured: boolean;
  recovering: boolean;
  callbackFailed: boolean;
  finishRecovery: () => void;
  requestPasswordCode: () => Promise<AuthResult>;
  signUp: (name: string, email: string, password: string) => Promise<AuthResult>;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signOut: () => Promise<AuthResult>;
  resetPassword: (email: string) => Promise<AuthResult>;
  updateProfile: (name: string) => Promise<AuthResult>;
  updateEmail: (email: string) => Promise<AuthResult>;
  updatePassword: (password: string, nonce?: string) => Promise<AuthResult>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const redirectUrl = new URL(import.meta.env.BASE_URL, window.location.origin).href;
const { recoveryCallback, recoveryTokenPresent, failedCallback } = (() => {
  const fragment = new URLSearchParams(window.location.hash.slice(1));
  const query = new URLSearchParams(window.location.search);
  return {
    recoveryCallback: fragment.get('type') === 'recovery' || query.has('recovery'),
    recoveryTokenPresent: fragment.get('type') === 'recovery' && fragment.has('access_token'),
    failedCallback: fragment.has('error') || query.has('error'),
  };
})();
const unavailable = { error: 'Account services are unavailable. You can still use the labs as a guest.' };
const recoveryKey = 'memoryflow-password-recovery';

function savedRecovery(userId?: string) {
  try {
    return Boolean(userId && sessionStorage.getItem(recoveryKey) === userId);
  } catch {
    return false;
  }
}

function saveRecovery(userId?: string) {
  try {
    if (userId) sessionStorage.setItem(recoveryKey, userId);
    else sessionStorage.removeItem(recoveryKey);
  } catch {
    // The active recovery screen still works when browser storage is disabled.
  }
}

function clearCallback() {
  const url = new URL(window.location.href);
  for (const key of ['recovery', 'error', 'error_code', 'error_description', 'code']) {
    url.searchParams.delete(key);
  }
  url.hash = '';
  window.history.replaceState(window.history.state, '', url);
}

function safeError(error: AuthError | null, fallback: string) {
  if (!error) return null;
  if (error.status === 429) return 'Too many attempts. Wait and try again.';
  if (error.code === 'weak_password') return 'Choose a stronger, unique password.';
  if (error.code === 'email_not_confirmed') return 'Confirm your email before signing in.';
  if (error.code === 'reauthentication_needed' || error.code === 'reauthentication_not_valid') {
    return 'Request a verification code and enter it to change your password.';
  }
  return fallback;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [recovering, setRecovering] = useState(false);
  const [callbackFailed, setCallbackFailed] = useState(failedCallback || (!supabase && recoveryCallback));
  const [awaitingRecovery, setAwaitingRecovery] = useState(Boolean(supabase) && recoveryTokenPresent);

  function finishRecovery() {
    saveRecovery();
    clearCallback();
    setRecovering(false);
    setCallbackFailed(false);
  }

  useEffect(() => {
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === 'PASSWORD_RECOVERY' && nextSession) {
        setAwaitingRecovery(false);
        saveRecovery(nextSession.user.id);
        setRecovering(true);
        setCallbackFailed(false);
        clearCallback();
      } else if (event === 'INITIAL_SESSION') {
        const pending = savedRecovery(nextSession?.user.id);
        setRecovering((current) => current || pending);
        if (failedCallback || (recoveryCallback && (!nextSession || !recoveryTokenPresent || window.location.hash.includes('access_token=')))) {
          setAwaitingRecovery(false);
          setCallbackFailed(true);
          clearCallback();
        }
      } else if (event === 'SIGNED_OUT') {
        setAwaitingRecovery(false);
        saveRecovery();
        setRecovering(false);
      }
      setSession(nextSession);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function signUp(
    name: string,
    email: string,
    password: string,
  ): Promise<AuthResult> {
    if (!supabase) return unavailable;
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name.trim() },
        emailRedirectTo: redirectUrl,
      },
    });

    return {
      error: safeError(error, 'Unable to create an account. Check your information and try again.'),
      needsEmailConfirmation: !error && !data.session,
    };
  }

  async function signIn(
    email: string,
    password: string,
  ): Promise<AuthResult> {
    if (!supabase) return unavailable;
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (!error) setCallbackFailed(false);
    return { error: safeError(error, 'Check your email and password and try again.') };
  }

  async function signOut(): Promise<AuthResult> {
    if (!supabase) return unavailable;
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    return { error: safeError(error, 'Unable to sign out. Try again.') };
  }

  async function resetPassword(email: string): Promise<AuthResult> {
    if (!supabase) return unavailable;
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: new URL('?recovery=1', redirectUrl).href,
    });

    return { error: safeError(error?.code === 'user_not_found' ? null : error, 'Unable to request a reset link. Try again.') };
  }

  async function updateProfile(name: string): Promise<AuthResult> {
    if (!supabase) return unavailable;
    const { error } = await supabase.auth.updateUser({
      data: { full_name: name.trim() },
    });

    return { error: safeError(error, 'Unable to update your name. Try again.') };
  }

  async function updateEmail(email: string): Promise<AuthResult> {
    if (!supabase) return unavailable;
    const { error } = await supabase.auth.updateUser({ email }, { emailRedirectTo: redirectUrl });
    return { error: safeError(error, 'Unable to update your email address. Try again.') };
  }

  async function updatePassword(password: string, nonce?: string): Promise<AuthResult> {
    if (!supabase) return unavailable;
    if (!Object.values(passwordRequirements(password)).every(Boolean)) return { error: passwordHelp };
    const { error } = await supabase.auth.updateUser({ password, nonce });
    return { error: safeError(error, 'Unable to update your password. Try again.') };
  }

  async function requestPasswordCode(): Promise<AuthResult> {
    if (!supabase) return unavailable;
    const { error } = await supabase.auth.reauthenticate();
    return { error: safeError(error, 'Unable to send a verification code. Try again.') };
  }

  const value: AuthContextValue = {
    user: session?.user ?? null,
    session,
    loading: loading || awaitingRecovery,
    configured: Boolean(supabase),
    recovering,
    callbackFailed,
    finishRecovery,
    requestPasswordCode,
    signUp,
    signIn,
    signOut,
    resetPassword,
    updateProfile,
    updateEmail,
    updatePassword,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
}
