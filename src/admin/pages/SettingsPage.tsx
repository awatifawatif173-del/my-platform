import type { ReactNode } from 'react';
import { useState } from 'react';
import { Settings as SettingsIcon, User, Lock, Save } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { useAuth } from '../contexts/AuthContext';
import { useLocale } from '../contexts/LocaleContext';

export function SettingsPage() {
  const { user } = useAuth();
  const { t } = useLocale();
  const [tab, setTab] = useState<'account' | 'login'>('account');

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-[var(--admin-hover)] flex items-center justify-center">
          <SettingsIcon className="w-5 h-5 text-[var(--admin-text)]" />
        </div>
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-[var(--admin-text)] tracking-tight">{t('settings.title')}</h2>
          <p className="text-xs text-[var(--admin-muted)] font-medium">{t('settings.subtitle')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-5">
        <Card padded={false}>
          <ul className="p-2 space-y-1">
            <SideTab active={tab === 'account'} onClick={() => setTab('account')} icon={<User className="w-4 h-4" />} label={t('settings.account')} />
            <SideTab active={tab === 'login'} onClick={() => setTab('login')} icon={<Lock className="w-4 h-4" />} label={t('settings.login')} />
          </ul>
        </Card>

        <div className="space-y-5">
          {tab === 'account' && (
            <Card>
              <h3 className="font-extrabold text-[var(--admin-text)] text-base mb-1">{t('settings.accountInfo')}</h3>
              <p className="text-xs text-[var(--admin-muted)] font-medium mb-4">{t('settings.accountDesc')}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormField label={t('settings.displayName')} defaultValue={user?.displayName ?? ''} />
                <FormField label={t('settings.username')} defaultValue={user?.username ?? ''} disabled />
                <FormField label={t('settings.email')} type="email" defaultValue={user?.email ?? ''} className="sm:col-span-2" />
              </div>
              <div className="mt-5 flex justify-end">
                <button className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-[#FF9800] text-white hover:bg-[#E68A00] active:scale-95 transition shadow-sm shadow-[#FF9800]/30">
                  <Save className="w-4 h-4" /> {t('settings.save')}
                </button>
              </div>
            </Card>
          )}

          {tab === 'login' && (
            <Card>
              <h3 className="font-extrabold text-[var(--admin-text)] text-base mb-1">{t('settings.securityTitle')}</h3>
              <p className="text-xs text-[var(--admin-muted)] font-medium mb-4">{t('settings.securityDesc')}</p>
              <div className="space-y-3">
                <FormField label={t('settings.currentPassword')} type="password" placeholder="••••••" />
                <FormField label={t('settings.newPassword')} type="password" placeholder="••••••" />
                <FormField label={t('settings.confirmPassword')} type="password" placeholder="••••••" />
              </div>
              <div className="mt-5 flex justify-end">
                <button className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-[#FF9800] text-white hover:bg-[#E68A00] active:scale-95 transition shadow-sm shadow-[#FF9800]/30">
                  <Save className="w-4 h-4" /> {t('settings.update')}
                </button>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function SideTab({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: ReactNode; label: string }) {
  return (
    <li>
      <button
        onClick={onClick}
        className={[
          'w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-bold transition-colors text-left',
          active ? 'bg-[#FF9800]/10 text-[#FF9800]' : 'text-[var(--admin-text-soft)] hover:bg-[var(--admin-hover)] hover:text-[var(--admin-text)]',
        ].join(' ')}
      >
        {icon}
        {label}
      </button>
    </li>
  );
}

function FormField({
  label, type = 'text', defaultValue, placeholder, disabled, className = '',
}: { label: string; type?: string; defaultValue?: string; placeholder?: string; disabled?: boolean; className?: string }) {
  return (
    <label className={['block', className].join(' ')}>
      <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[var(--admin-muted)] mb-1.5">{label}</span>
      <input
        type={type}
        defaultValue={defaultValue}
        placeholder={placeholder}
        disabled={disabled}
        className="w-full h-10 px-3 rounded-xl bg-[var(--admin-input)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] outline-none focus:border-[#FF9800]/50 focus:ring-4 focus:ring-[#FF9800]/15 transition disabled:opacity-60 disabled:cursor-not-allowed"
      />
    </label>
  );
}
