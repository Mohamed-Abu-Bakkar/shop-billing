import { useEffect, useState } from 'react';
import { useQuery } from 'convex/react';
import { api } from '@convex/_generated/api';
import type { Customer, Invoice, Item, Payment } from '@/types';
import Dashboard from '@/components/Dashboard';
import BillingScreen from '@/components/BillingScreen';
import InventoryPage from '@/components/InventoryPage';
import CustomersPage from '@/components/CustomersPage';
import ReportsPage from '@/components/ReportsPage';
import PaymentsPage from '@/components/PaymentsPage';
import InvoicesPage from '@/components/InvoicesPage';
import { store } from '@/lib/store';
import { BarChart3, Boxes, CreditCard, FileText, LayoutDashboard, Menu, Plus, Search, Users, Wallet, X, Zap } from 'lucide-react';
import GlobalSearch from '@/components/GlobalSearch';

type Page = 'dashboard' | 'billing' | 'inventory' | 'customers' | 'reports' | 'payments' | 'invoices';
const nav = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'billing', label: 'New bill', icon: Plus },
  { id: 'inventory', label: 'Items & stock', icon: Boxes },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'payments', label: 'Payments', icon: Wallet },
  { id: 'invoices', label: 'Sales & invoices', icon: FileText },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
] as const;
const titles: Record<Page, string> = { dashboard: 'Overview', billing: 'Create a bill', inventory: 'Items & stock', customers: 'Customers', payments: 'Payments', reports: 'Business reports', invoices: 'Sales & invoices' };

export default function Index() {
  const [page, setPage] = useState<Page>('dashboard');
  const [moreOpen, setMoreOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [pageSearch, setPageSearch] = useState<{ page: Page; query: string; key: number } | null>(null);
  const invoices = useQuery(api.shop.listInvoices, {}) as Invoice[] | undefined;
  const customers = useQuery(api.shop.listCustomers, {}) as Customer[] | undefined;
  const items = useQuery(api.shop.listItems, {}) as Item[] | undefined;
  const payments = useQuery(api.shop.listPayments, {}) as Payment[] | undefined;
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearchOpen(true); return; }
      if (e.key === 'Escape') { setMoreOpen(false); setSearchOpen(false); return; }
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.getAttribute('contenteditable') === 'true') return;
      if (e.key.toLowerCase() === 'n' && !e.ctrlKey && !e.altKey && !e.metaKey) { e.preventDefault(); setPage('billing'); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); setPage('dashboard'); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);
  const go = (p: string) => { setPage(p as Page); setMoreOpen(false); window.scrollTo({ top: 0, behavior: 'auto' }); };
  const common = { onBack: () => go('dashboard') };
  const content = page === 'billing' ? <BillingScreen {...common} items={items} customers={customers} invoices={invoices} payments={payments} />
    : page === 'inventory' ? <InventoryPage key={pageSearch?.key ?? 'inventory'} {...common} initialSearch={pageSearch?.page === 'inventory' ? pageSearch.query : ''} />
    : page === 'customers' ? <CustomersPage key={pageSearch?.key ?? 'customers'} {...common} initialSearch={pageSearch?.page === 'customers' ? pageSearch.query : ''} />
    : page === 'payments' ? <PaymentsPage key={pageSearch?.key ?? 'payments'} {...common} initialSearch={pageSearch?.page === 'payments' ? pageSearch.query : ''} />
    : page === 'invoices' ? <InvoicesPage key={pageSearch?.key ?? 'invoices'} invoices={invoices} onBack={common.onBack} initialSearch={pageSearch?.page === 'invoices' ? pageSearch.query : ''} />
    : page === 'reports' ? <ReportsPage {...common} invoices={invoices} items={items} customers={customers} payments={payments} />
    : <Dashboard invoices={invoices} items={items} customers={customers} payments={payments} customerCount={customers?.length ?? 0} itemCount={items?.length ?? 0} onNavigate={go} />;
  const ready = invoices !== undefined && customers !== undefined && items !== undefined && payments !== undefined;
  return <div className="app-shell">
    <aside className="app-sidebar">
      <button className="brand-lockup" onClick={() => go('dashboard')}><span className="brand-mark"><Zap size={21} /></span><span><strong>{store.name}</strong><small>RETAIL MANAGEMENT</small></span></button>
      <div className="sidebar-section-label">WORKSPACE</div>
      <nav className="sidebar-nav">{nav.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => go(id)} className={`sidebar-link ${page === id ? 'active' : ''}`}><Icon size={18} /><span>{label}</span>{id === 'billing' && <kbd>N</kbd>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="store-status"><span className="status-dot" /><span><strong>Workspace ready</strong><small>Live business data</small></span></div><div className="sidebar-partner">Powered by <strong>{store.partnerName}</strong></div></div>
    </aside>
    <div className="app-main">
      <header className={`app-topbar ${page !== 'dashboard' ? 'subpage-topbar' : ''}`}><div className="topbar-title"><span className="mobile-brand-mark"><Zap size={18} /></span><div><span className="eyebrow">SRI MAHALINGAM ELECTRICALS</span><h1>{titles[page]}</h1></div></div><div className="topbar-actions"><button className="global-search-trigger" onClick={() => setSearchOpen(true)} aria-label="Search your business"><Search size={17} /><span>Search anything...</span><kbd>⌘ K</kbd></button><span className="topbar-date">{new Date().toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}</span><button className="topbar-new-bill" onClick={() => go('billing')}><Plus size={16} /> New bill</button></div></header>
      <main className="app-content">{!ready && page === 'dashboard' ? <div className="loading-state"><span className="loading-spinner" /><strong>Preparing your workspace</strong><span>Syncing your shop data…</span></div> : content}</main>
      <nav className="mobile-bottom-nav">{nav.slice(0, 4).map(({ id, icon: Icon }) => <button key={id} onClick={() => go(id)} className={page === id ? 'active' : ''}><Icon size={19} /><span>{id === 'dashboard' ? 'Home' : id === 'billing' ? 'Billing' : id === 'inventory' ? 'Items' : 'People'}</span></button>)}<button onClick={() => setMoreOpen(v => !v)} className={moreOpen || page === 'payments' || page === 'reports' ? 'active' : ''}>{moreOpen ? <X size={19} /> : <Menu size={19} />}<span>More</span></button></nav>
      {searchOpen && <GlobalSearch items={items ?? []} customers={customers ?? []} invoices={invoices ?? []} payments={payments ?? []} onClose={() => setSearchOpen(false)} onSelect={(result) => { const target: Page = result.type === "item" ? "inventory" : result.type === "customer" ? "customers" : result.type === "invoice" ? "invoices" : "payments"; setPageSearch({ page: target, query: result.title, key: Date.now() }); setSearchOpen(false); go(target); }} />}
      {moreOpen && <><button className="mobile-menu-backdrop" aria-label="Close menu" onClick={() => setMoreOpen(false)} /><div className="mobile-more-menu"><button onClick={() => go('invoices')}><FileText size={18} /> Sales & invoices</button><button onClick={() => go('payments')}><CreditCard size={18} /> Payments</button><button onClick={() => go('reports')}><FileText size={18} /> Reports</button></div></>}
    </div>
  </div>;
}
