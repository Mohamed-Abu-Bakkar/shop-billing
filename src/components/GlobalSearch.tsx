import { useEffect, useMemo, useRef, useState } from 'react';
import type { Customer, Invoice, Item, Payment } from '@/types';
import { Search, X, Package, Users, FileText, Wallet, Clock3, ArrowUpRight, CornerDownLeft } from 'lucide-react';

type SearchResult =
  | { type: 'item'; id: string; title: string; subtitle: string; meta: string; item: Item }
  | { type: 'customer'; id: string; title: string; subtitle: string; meta: string; customer: Customer }
  | { type: 'invoice'; id: string; title: string; subtitle: string; meta: string; invoice: Invoice }
  | { type: 'payment'; id: string; title: string; subtitle: string; meta: string; payment: Payment };

type SearchTab = 'all' | 'items' | 'customers' | 'bills' | 'payments';

interface SearchOverlayProps {
  items: Item[];
  customers: Customer[];
  invoices: Invoice[];
  payments: Payment[];
  onClose: () => void;
  onSelect: (result: SearchResult) => void;
}

const RECENT_KEY = 'mahalingam-search-history-v1';
const normalize = (value: unknown) => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const matches = (query: string, fields: unknown[]) => {
  const haystack = normalize(fields.join(' '));
  const tokens = normalize(query).split(/\s+/).filter(Boolean);
  return tokens.length > 0 && tokens.every(token => haystack.includes(token));
};
const normalizeItemText = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[“”″]/g, '"');
const matchesItemSearch = (query: string, fields: unknown[]) => {
  const rawQuery = normalizeItemText(query).trim();
  if (!rawQuery) return true;
  const inchPattern = /(^|[^\d/])(\d+(?:\s+\d+)?(?:\/\d+)?)\s*(?:"|in\b|inch(?:es)?\b)/g;
  const measurements = [...rawQuery.matchAll(inchPattern)].map(match => match[2].replace(/\s+/g, ''));
  const remainingQuery = rawQuery.replace(inchPattern, ' ').replace(/["“”″]/g, ' ').replace(/\s+/g, ' ').trim();
  const haystack = normalizeItemText(fields.join(' '));
  for (const measurement of measurements) {
    const exactInch = new RegExp('(^|[^\\d/])' + measurement + '\\s*(?:"|in\\b|inch(?:es)?\\b)', 'i');
    if (!exactInch.test(haystack)) return false;
  }
  return remainingQuery.split(/\s+/).filter(Boolean).every(token => haystack.includes(token));
};


const itemSearchRank = (query: string, fields: unknown[]) => {
  const q = normalizeItemText(query).trim();
  if (!q) return 0;
  const name = normalizeItemText(String(fields[0] ?? ''));
  const values = fields.map(value => normalizeItemText(String(value ?? '')));
  if (name === q) return 0;
  if (name.startsWith(q)) return 1;
  if (name.includes(q)) return 2;
  if (values.some(value => value === q)) return 3;
  if (values.some(value => value.startsWith(q))) return 4;
  return 5;
};

const money = (value: number) => '₹' + value.toLocaleString('en-IN');

const tabItems: { id: SearchTab; label: string }[] = [
  { id: 'all', label: 'All' }, { id: 'items', label: 'Items' },
  { id: 'customers', label: 'People' }, { id: 'bills', label: 'Bills' }, { id: 'payments', label: 'Payments' },
];

export default function SearchOverlay({ items, customers, invoices, payments, onClose, onSelect }: SearchOverlayProps) {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<SearchTab>('all');
  const [recent, setRecent] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]').slice(0, 6); } catch { return []; }
  });
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);
  useEffect(() => { setActiveIndex(0); }, [query, tab]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim();
    if (!q) return [];
    const found: SearchResult[] = [];
    if (tab === 'all' || tab === 'items') items.forEach(item => {
      if (matchesItemSearch(q, [item.name, item.brand, item.category, item.unit, ...item.alternates])) {
        found.push({ type: 'item', id: item.id, title: item.name, subtitle: [item.brand, item.category].filter(Boolean).join(' · '), meta: `${item.stock} ${item.unit} in stock · Retail ${money(item.retailPrice)}`, item });
      }
    });
    found.sort((a, b) => {
      if (a.type !== 'item' || b.type !== 'item') return 0;
      return itemSearchRank(q, [a.item.name, a.item.brand, a.item.category, a.item.unit, ...a.item.alternates]) - itemSearchRank(q, [b.item.name, b.item.brand, b.item.category, b.item.unit, ...b.item.alternates]);
    });
    if (tab === 'all' || tab === 'customers') customers.forEach(customer => {
      if (matches(q, [customer.name, customer.phone, customer.gstin, customer.address, customer.isElectrician ? 'electrician' : '', customer.behaviorScore])) {
        found.push({ type: 'customer', id: customer.id, title: customer.name, subtitle: [customer.phone, customer.isElectrician ? 'Electrician' : 'Customer'].filter(Boolean).join(' · '), meta: customer.totalCredit > 0 ? `${money(customer.totalCredit)} outstanding` : 'No outstanding balance', customer });
      }
    });
    if (tab === 'all' || tab === 'bills') invoices.forEach(invoice => {
      if (matches(q, [invoice.invoiceNo, invoice.customerName, invoice.buyingForClient, invoice.status, invoice.type, invoice.paymentMethod, invoice.items.map(line => line.name).join(' '), invoice.totalAmount, new Date(invoice.createdAt).toLocaleDateString('en-IN')])) {
        found.push({ type: 'invoice', id: invoice.id, title: invoice.invoiceNo, subtitle: invoice.customerName || 'Walk-in customer', meta: `${money(invoice.totalAmount)} · ${invoice.status} · ${new Date(invoice.createdAt).toLocaleDateString('en-IN')}`, invoice });
      }
    });
    if (tab === 'all' || tab === 'payments') payments.forEach(payment => {
      const linkedInvoice = invoices.find(invoice => invoice.id === payment.invoiceId);
      if (matches(q, [payment.customerName, payment.method, payment.amount, linkedInvoice?.invoiceNo, new Date(payment.createdAt).toLocaleDateString('en-IN')])) {
        found.push({ type: 'payment', id: payment.id, title: payment.customerName, subtitle: [payment.method, linkedInvoice?.invoiceNo].filter(Boolean).join(' · ') || 'General payment', meta: `${money(payment.amount)} received · ${new Date(payment.createdAt).toLocaleDateString('en-IN')}`, payment });
      }
    });
    const normalizedQuery = normalize(q);
    return found.sort((a, b) => {
      const score = (r: SearchResult) => normalize(r.title).startsWith(normalizedQuery) ? 2 : normalize(r.title).includes(normalizedQuery) ? 1 : 0;
      return score(b) - score(a);
    }).slice(0, 40);
  }, [query, tab, items, customers, invoices, payments]);

  const remember = (value: string) => {
    const next = [value.trim(), ...recent.filter(entry => normalize(entry) !== normalize(value))].slice(0, 6);
    setRecent(next);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* local history is optional */ }
  };

  const choose = (result: SearchResult) => {
    if (query.trim()) remember(query);
    onSelect(result);
  };

  const iconFor = (type: SearchResult['type']) => {
    if (type === 'item') return <Package size={18} />;
    if (type === 'customer') return <Users size={18} />;
    if (type === 'invoice') return <FileText size={18} />;
    return <Wallet size={18} />;
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' && results.length) { event.preventDefault(); setActiveIndex(index => (index + 1) % results.length); }
    if (event.key === 'ArrowUp' && results.length) { event.preventDefault(); setActiveIndex(index => (index - 1 + results.length) % results.length); }
    if (event.key === 'Enter' && results[activeIndex]) { event.preventDefault(); choose(results[activeIndex]); }
    if (event.key === 'Escape') onClose();
  };

  const grouped = tab === 'all' ? [
    { id: 'item', label: 'Items', icon: <Package size={15} /> },
    { id: 'customer', label: 'People', icon: <Users size={15} /> },
    { id: 'invoice', label: 'Bills', icon: <FileText size={15} /> },
    { id: 'payment', label: 'Payments', icon: <Wallet size={15} /> },
  ] : [];

  return <div className="global-search-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="global-search-dialog" role="dialog" aria-modal="true" aria-label="Search your business">
      <div className="global-search-input-wrap">
        <Search size={21} className="global-search-main-icon" />
        <input ref={inputRef} value={query} onChange={event => setQuery(event.target.value)} onKeyDown={handleKeyDown}
          placeholder="Search items, people, bills and payments" aria-label="Search items, people, bills and payments" />
        {query && <button className="global-search-clear" onClick={() => setQuery('')} aria-label="Clear search"><X size={17} /></button>}
        <button className="global-search-close" onClick={onClose} aria-label="Close search"><kbd>ESC</kbd></button>
      </div>
      <div className="global-search-tabs" role="tablist" aria-label="Search categories">
        {tabItems.map(item => <button key={item.id} role="tab" aria-selected={tab === item.id} className={tab === item.id ? 'active' : ''} onClick={() => setTab(item.id)}>{item.label}</button>)}
      </div>
      <div className="global-search-content">
        {!query.trim() ? <div className="global-search-recent">
          <div className="global-search-section-heading"><span>RECENT SEARCHES</span>{recent.length > 0 && <button onClick={() => { setRecent([]); try { localStorage.removeItem(RECENT_KEY); } catch { /* optional */ } }}>Clear</button>}</div>
          {recent.length ? recent.map(value => <button key={value} className="global-search-recent-row" onClick={() => setQuery(value)}><Clock3 size={16} /><span>{value}</span><ArrowUpRight size={15} /></button>) : <div className="global-search-hint"><Search size={24} /><strong>Find anything in your shop</strong><span>Search by product, brand, customer name, phone number, invoice number or payment.</span></div>}
        </div> : results.length === 0 ? <div className="global-search-hint"><Search size={24} /><strong>No results found</strong><span>Try a different name, phone number, product, invoice number or keyword.</span></div> : tab === 'all' ? <div className="global-search-results">
          {grouped.map(group => {
            const groupResults = results.filter(result => result.type === group.id);
            if (!groupResults.length) return null;
            return <div className="global-search-group" key={group.id}><div className="global-search-section-heading"><span>{group.icon}{group.label}</span><small>{groupResults.length}</small></div>
              {groupResults.slice(0, 6).map(result => {
                const index = results.indexOf(result);
                return <button key={result.id} className={`global-search-result ${activeIndex === index ? 'selected' : ''}`} onMouseEnter={() => setActiveIndex(index)} onClick={() => choose(result)}>
                  <span className={`global-search-result-icon ${result.type}`}>{iconFor(result.type)}</span><span className="global-search-result-copy"><strong>{result.title}</strong><small>{result.subtitle}</small></span><span className="global-search-result-meta">{result.meta}</span>
                </button>;
              })}
            </div>;
          })}
        </div> : <div className="global-search-results">{results.map((result, index) => <button key={result.id} className={`global-search-result ${activeIndex === index ? 'selected' : ''}`} onMouseEnter={() => setActiveIndex(index)} onClick={() => choose(result)}>
          <span className={`global-search-result-icon ${result.type}`}>{iconFor(result.type)}</span><span className="global-search-result-copy"><strong>{result.title}</strong><small>{result.subtitle}</small></span><span className="global-search-result-meta">{result.meta}</span>
        </button>)}</div>}
      </div>
      <footer className="global-search-footer"><span><kbd>↑</kbd><kbd>↓</kbd> Navigate</span><span><kbd>↵</kbd> Open result</span><span><CornerDownLeft size={13} /> Search across live shop data</span></footer>
    </section>
  </div>;
}
