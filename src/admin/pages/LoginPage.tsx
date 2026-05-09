import type { ReactNode } from 'react';
import { FormEvent, useState } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Loader2, Lock, User, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isAuthenticated) {
    const from = (location.state as { from?: string } | null)?.from ?? '/admin';
    return <Navigate to={from} replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await login(username, password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? 'Erreur de connexion.');
      return;
    }
    const from = (location.state as { from?: string } | null)?.from ?? '/admin';
    navigate(from, { replace: true });
  }

  return (
    <div className="admin-shell min-h-screen w-full flex items-center justify-center px-4 bg-[var(--admin-bg)] text-[var(--admin-text)] relative overflow-hidden">
      {/* Ambient background */}
      <div aria-hidden className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-32 -left-32 w-[420px] h-[420px] rounded-full bg-[#FF9800]/15 blur-[140px]" />
        <div className="absolute -bottom-40 -right-40 w-[480px] h-[480px] rounded-full bg-[#3E2723]/30 blur-[160px]" />
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
            backgroundSize: '32px 32px',
          }}
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="relative w-full max-w-md"
      >
        {/* Brand */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FF9800] to-[#E07B25] shadow-xl shadow-[#FF9800]/30 mb-3">
            <span className="text-white text-2xl">🐚</span>
          </div>
          <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#FF9800]">Admin</p>
          <h1 className="text-2xl font-extrabold text-[var(--admin-text)] mt-1 tracking-tight">CAURI Shop</h1>
          <p className="text-xs font-medium text-[var(--admin-muted)] mt-1">Connectez-vous pour accéder au tableau de bord</p>
        </div>

        {/* Card */}
        <div className="rounded-3xl p-[1.5px] bg-gradient-to-br from-[#FF9800]/40 via-[#FF9800]/10 to-transparent">
          <div className="rounded-3xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-6 sm:p-7 shadow-2xl">
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Field
                label="Identifiant"
                icon={<User className="w-4 h-4" />}
                value={username}
                onChange={setUsername}
                autoComplete="username"
                placeholder="ismail"
                autoFocus
              />
              <Field
                label="Mot de passe"
                icon={<Lock className="w-4 h-4" />}
                value={password}
                onChange={setPassword}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="••••••"
                trailing={
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="text-[var(--admin-muted)] hover:text-[var(--admin-text)] transition-colors"
                    aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
              />

              {error && (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-[12px] font-bold text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2"
                >
                  {error}
                </motion.p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-1 inline-flex items-center justify-center gap-2 bg-gradient-to-br from-[#FF9800] to-[#E68A00] text-white font-extrabold py-3 rounded-2xl text-sm shadow-lg shadow-[#FF9800]/30 hover:from-[#E68A00] hover:to-[#D17C00] active:scale-[0.99] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Connexion…
                  </>
                ) : (
                  'Se connecter'
                )}
              </button>

              <div className="flex items-center justify-center gap-1.5 pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">Connexion sécurisée</span>
              </div>
            </form>
          </div>
        </div>

        <p className="text-center text-[11px] text-[var(--admin-muted)] mt-5 font-medium">
          Accès réservé à l'équipe interne CAURI Shop.
        </p>
      </motion.div>
    </div>
  );
}

interface FieldProps {
  label: string;
  icon: ReactNode;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  autoFocus?: boolean;
  trailing?: ReactNode;
}

function Field({ label, icon, value, onChange, type = 'text', placeholder, autoComplete, autoFocus, trailing }: FieldProps) {
  return (
    <label className="block">
      <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)] mb-1.5">{label}</span>
      <span className="relative flex items-center">
        <span className="absolute left-3 text-[var(--admin-muted)]">{icon}</span>
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          className="w-full h-11 pl-9 pr-9 rounded-xl bg-[var(--admin-input)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] placeholder:text-[var(--admin-muted)] outline-none focus:border-[#FF9800]/50 focus:ring-4 focus:ring-[#FF9800]/15 transition"
        />
        {trailing && <span className="absolute right-3">{trailing}</span>}
      </span>
    </label>
  );
}
