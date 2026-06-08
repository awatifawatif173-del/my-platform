import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Mail, Phone, Users, Loader2 } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { MOCK_CUSTOMERS, type AdminCustomer } from '../data/mock';
import { fetchOrders } from '../data/db';
import { useLocale } from '../contexts/LocaleContext';
import { ExportButton } from '../components/ExportButton';
import type { ExportColumn } from '../lib/export';

const CUSTOMER_EXPORT_COLUMNS: ExportColumn<AdminCustomer>[] = [
  { header: 'Nom', value: (c) => c.name },
  { header: 'Email', value: (c) => c.email },
  { header: 'Téléphone', value: (c) => c.phone },
  { header: 'Ville', value: (c) => c.city },
  { header: 'Commandes', value: (c) => c.totalOrders },
  { header: 'Total dépensé (FCFA)', value: (c) => c.totalSpent },
  { header: 'Dernière commande', value: (c) => new Date(c.lastOrder).toLocaleDateString('fr-FR') },
];

export function CustomersPage() {
  const { t } = useLocale();
  const [query, setQuery] = useState('');
  const [allCustomers, setAllCustomers] = useState(MOCK_CUSTOMERS.slice(0, 5));
  const [loading, setLoading] = useState(true);

  const [searchParams] = useSearchParams();
  useEffect(() => { const q = searchParams.get('q'); if (q != null) setQuery(q); }, [searchParams]);

  useEffect(() => {
    fetchOrders().then((orders) => {
      const fromOrders = orders.map((o, i) => ({
        id: `DB-${i}`,
        name: o.customerName,
        email: o.customerEmail || `${o.customerName.toLowerCase().replace(/\s+/g, '.')}@email.com`,
        phone: o.customerPhone,
        city: o.market,
        totalOrders: 1,
        totalSpent: o.total,
        lastOrder: o.date,
      }));
      // Merge with mock, deduplicate by phone
      const seen = new Set<string>();
      const merged = [...fromOrders, ...MOCK_CUSTOMERS.slice(0, 5)].filter((c) => {
        if (seen.has(c.phone)) return false;
        seen.add(c.phone);
        return true;
      });
      setAllCustomers(merged);
      setLoading(false);
    });
  }, []);

  const filtered = allCustomers.filter((c) =>
    [c.name, c.email, c.phone, c.city].some((f) => f.toLowerCase().includes(query.toLowerCase())),
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 gap-3 text-[var(--admin-muted)]">
        <Loader2 className="w-6 h-6 animate-spin" />
        <span className="text-sm font-medium">{t('common.loading')}</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-cyan-500/15 flex items-center justify-center">
            <Users className="w-5 h-5 text-cyan-500" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[var(--admin-text)] tracking-tight">{allCustomers.length} {t('customers.title')}</h2>
            <p className="text-xs text-[var(--admin-muted)] font-medium">{t('customers.subtitle')}</p>
          </div>
        </div>
        <ExportButton rows={filtered} columns={CUSTOMER_EXPORT_COLUMNS} filename="clients" title="Clients" />
      </div>

      <Card padded={false}>
        <div className="p-3 border-b border-[var(--admin-border)]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--admin-muted)]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un client…"
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-[var(--admin-input)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] outline-none focus:border-[#FF9800]/50 focus:ring-4 focus:ring-[#FF9800]/15 transition"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-wider text-[var(--admin-muted)] border-b border-[var(--admin-border)]">
                <th className="px-4 py-3">Client</th>
                <th className="px-2 py-3">Contact</th>
                <th className="px-2 py-3">Ville</th>
                <th className="px-2 py-3 text-right">Commandes</th>
                <th className="px-2 py-3 text-right">Total dépensé</th>
                <th className="px-4 py-3 text-right">Dernière commande</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => {
                const initials = c.name.split(' ').map((p) => p.charAt(0)).slice(0, 2).join('');
                return (
                  <tr key={c.id} className="border-b border-[var(--admin-border)] last:border-0 hover:bg-[var(--admin-hover)] transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#FF9800] to-[#E07B25] text-white text-xs font-extrabold uppercase flex items-center justify-center">
                          {initials}
                        </span>
                        <div>
                          <p className="font-bold text-[var(--admin-text)]">{c.name}</p>
                          <p className="text-[11px] text-[var(--admin-muted)]">{c.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-3">
                      <div className="flex flex-col gap-0.5">
                        <span className="inline-flex items-center gap-1.5 text-xs text-[var(--admin-text-soft)]"><Mail className="w-3 h-3 text-[var(--admin-muted)]" /> {c.email}</span>
                        <span className="inline-flex items-center gap-1.5 text-xs text-[var(--admin-text-soft)]"><Phone className="w-3 h-3 text-[var(--admin-muted)]" /> {c.phone}</span>
                      </div>
                    </td>
                    <td className="px-2 py-3 text-[var(--admin-muted)]">{c.city}</td>
                    <td className="px-2 py-3 text-right font-bold text-[var(--admin-text)] tabular-nums">{c.totalOrders}</td>
                    <td className="px-2 py-3 text-right font-extrabold text-[var(--admin-text)] tabular-nums whitespace-nowrap">
                      {c.totalSpent.toLocaleString('fr-FR')} <span className="text-[10px] text-[var(--admin-muted)]">FCFA</span>
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-[var(--admin-muted)] tabular-nums whitespace-nowrap">
                      {new Date(c.lastOrder).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
