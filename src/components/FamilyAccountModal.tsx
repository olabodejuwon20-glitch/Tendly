import React, { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Download,
  LogOut,
  Share,
  ShieldCheck,
  Smartphone,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import type { CaregiverMember } from '../types/tendly';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { TendlyAppIcon } from './TendlyLogo';

interface FamilyAccountModalProps {
  isOpen: boolean;
  userEmail: string | null;
  caregivers: CaregiverMember[];
  canPromptInstall: boolean;
  isIosInstallable: boolean;
  isInstalled: boolean;
  onPromptInstall: () => void;
  onClose: () => void;
  onInviteCaregiver: (email: string) => Promise<void>;
  onRemoveCaregiver: (id: string) => Promise<void>;
  onAuthSuccess: () => void;
}

export const FamilyAccountModal: React.FC<FamilyAccountModalProps> = ({
  isOpen,
  userEmail,
  caregivers,
  canPromptInstall,
  isIosInstallable,
  isInstalled,
  onPromptInstall,
  onClose,
  onInviteCaregiver,
  onRemoveCaregiver,
  onAuthSuccess,
}) => {
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!isOpen) return null;

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      if (authMode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName } },
        });
        if (error) throw error;
        setStatusMsg('Account created! Check your inbox if email confirmation is enabled.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setStatusMsg('Signed in to Tendly Cloud.');
        onAuthSuccess();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    onAuthSuccess();
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await onInviteCaregiver(inviteEmail.trim());
      setInviteEmail('');
      setStatusMsg('Caregiver access added.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not invite caregiver.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-900/40 backdrop-blur-[2px] sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="family-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up max-h-[88dvh] w-full max-w-[430px] overflow-y-auto overscroll-contain rounded-t-[28px] bg-white p-5 pb-safe shadow-2xl sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-tendly-line sm:hidden" />
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <TendlyAppIcon className="h-10 w-10 shrink-0 rounded-xl shadow-sm" />
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-tendly-forest">
                Tendly Family · Care smarter. Grow together.
              </span>
              <h2 id="family-modal-title" className="font-heading text-xl font-extrabold text-tendly-ink">
                Caregiver Access
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close family access modal"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-tendly-canvas text-tendly-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Cloud Sync / Auth Status */}
        <div className="mt-4 rounded-[22px] bg-tendly-mint-soft p-4 border border-tendly-green/20">
          <div className="flex items-start gap-2.5">
            <Cloud className="mt-0.5 h-5 w-5 shrink-0 text-tendly-forest" />
            <div className="text-xs text-tendly-subink">
              {userEmail ? (
                <>
                  <div className="font-bold text-tendly-forest">Synced as {userEmail}</div>
                  <p className="mt-0.5">Row-Level Security keeps your family profiles and scan history private.</p>
                </>
              ) : isSupabaseConfigured ? (
                <>
                  <div className="font-bold text-tendly-forest">Supabase Ready — Sign in to sync</div>
                  <p className="mt-0.5">Sign in below to sync child profiles, scan logs, and caregiver invites across devices.</p>
                </>
              ) : (
                <>
                  <div className="font-bold text-tendly-forest">Live Scan &amp; AI Mode</div>
                  <p className="mt-0.5">
                    Barcode lookup, Vision OCR, and Tendly AI run live against this device&apos;s profiles. Optional:{' '}
                    add <code className="font-mono text-[11px]">VITE_SUPABASE_URL</code> &amp;{' '}
                    <code className="font-mono text-[11px]">VITE_SUPABASE_ANON_KEY</code> to sync across devices.
                  </p>
                </>
              )}
            </div>
          </div>

          {userEmail && (
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-white text-xs font-bold text-tendly-ink shadow-sm"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          )}
        </div>

        {statusMsg && (
          <div className="mt-3 flex items-center gap-2 rounded-2xl bg-tendly-mint px-3.5 py-2.5 text-xs font-semibold text-tendly-forest">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {statusMsg}
          </div>
        )}

        {errorMsg && (
          <div className="mt-3 rounded-2xl bg-tendly-crimson-soft px-3.5 py-2.5 text-xs font-semibold text-tendly-crimson">
            {errorMsg}
          </div>
        )}

        {/* Auth Form when Supabase configured & signed out */}
        {isSupabaseConfigured && !userEmail && (
          <form onSubmit={(e) => void handleAuth(e)} className="mt-4 space-y-2.5 rounded-[22px] border border-tendly-line p-4">
            <div className="flex gap-1 rounded-full bg-tendly-canvas p-1">
              <button
                type="button"
                onClick={() => setAuthMode('signin')}
                className={`min-h-[38px] flex-1 rounded-full text-xs font-bold ${
                  authMode === 'signin' ? 'bg-white text-tendly-ink shadow-sm' : 'text-tendly-muted'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('signup')}
                className={`min-h-[38px] flex-1 rounded-full text-xs font-bold ${
                  authMode === 'signup' ? 'bg-white text-tendly-ink shadow-sm' : 'text-tendly-muted'
                }`}
              >
                Create Account
              </button>
            </div>

            {authMode === 'signup' && (
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Parent Full Name"
                className="min-h-[44px] w-full rounded-2xl border border-tendly-line px-3.5 text-xs"
              />
            )}
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="min-h-[44px] w-full rounded-2xl border border-tendly-line px-3.5 text-xs"
            />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min 6 characters)"
              className="min-h-[44px] w-full rounded-2xl border border-tendly-line px-3.5 text-xs"
            />
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] w-full rounded-full bg-tendly-green-dark text-xs font-bold text-white"
            >
              {authMode === 'signin' ? 'Sign In' : 'Sign Up'}
            </button>
          </form>
        )}

        {/* Co-Parent / Caregiver Invites */}
        <div className="mt-5">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-tendly-muted">
            <ShieldCheck className="h-4 w-4 text-tendly-green-dark" />
            Invited Co-Parents &amp; Caregivers
          </div>

          <form onSubmit={(e) => void handleInvite(e)} className="mt-2.5 flex gap-2">
            <input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="caregiver@example.com"
              aria-label="Caregiver email"
              className="min-h-[44px] flex-1 rounded-full border border-tendly-line bg-tendly-canvas/40 px-4 text-xs text-tendly-ink focus:border-tendly-green focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy}
              className="flex min-h-[44px] items-center gap-1.5 rounded-full bg-tendly-forest px-4 text-xs font-bold text-white"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Invite
            </button>
          </form>

          <div className="mt-3 space-y-2">
            {caregivers.length === 0 ? (
              <p className="text-xs text-tendly-muted">No caregivers invited yet.</p>
            ) : (
              caregivers.map((cg) => (
                <div
                  key={cg.id}
                  className="flex min-h-[50px] items-center justify-between rounded-2xl bg-tendly-canvas/60 px-3.5 py-2"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-tendly-ink">{cg.caregiver_email}</div>
                    <div className="text-[11px] capitalize text-tendly-muted">
                      {cg.role} · {cg.status}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onRemoveCaregiver(cg.id)}
                    aria-label={`Remove ${cg.caregiver_email}`}
                    className="flex h-10 w-10 items-center justify-center rounded-full text-tendly-muted hover:bg-white hover:text-tendly-crimson"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Installable Web App (PWA) Section */}
        <div className="mt-5 rounded-[22px] border border-tendly-line bg-tendly-sage/60 p-4">
          <div className="flex items-start gap-2.5">
            <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-tendly-forest" />
            <div className="flex-1 text-xs text-tendly-subink">
              <div className="font-bold text-tendly-ink">Install Tendly App</div>
              {isInstalled ? (
                <p className="mt-0.5 text-tendly-forest">
                  Running as an installed standalone web app.
                </p>
              ) : canPromptInstall ? (
                <>
                  <p className="mt-0.5">
                    Install Tendly onto your device for quick standalone launch and offline shell support.
                  </p>
                  <button
                    type="button"
                    onClick={onPromptInstall}
                    className="mt-2.5 inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-tendly-forest px-4 text-xs font-bold text-white"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Install Now
                  </button>
                </>
              ) : isIosInstallable ? (
                <p className="mt-0.5 flex flex-wrap items-center gap-1">
                  In Safari, tap <Share className="inline h-3.5 w-3.5 text-tendly-forest" /> then choose{' '}
                  <strong className="text-tendly-ink">Add to Home Screen</strong>.
                </p>
              ) : (
                <p className="mt-0.5">
                  Install anytime via your browser&apos;s address-bar install icon or menu (&ldquo;Install Tendly&rdquo;).
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
