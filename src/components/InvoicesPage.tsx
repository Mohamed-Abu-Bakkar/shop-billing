import { useEffect, useMemo, useState } from 'react';
import type { Invoice } from '@/types';
import BillTemplate from './BillTemplate';
import { FileText, Search } from 'lucide-react';

export default function InvoicesPage({ invoices = [], onBack, initialSearch = '' }: { invoices?: Invoice[]; onBack: () => void; initialSearch?: string }) {
  const [search, setSearch] = useState(initialSearch);
  useEffect(() => setSearch(initialSearch), [initialSearch]);
  const [filter, setFilter] = useState<'all' | 'paid' | 'pending'>('all');
  const [selected, setSelected] = useState<Invoice | null>(null);
  const filtered = useMemo(() => invoices.filter(invoice => {
    const query = search.toLowerCase();
    const searchable = [invoice.invoiceNo, invoice.customerName || 'walk-in', invoice.buyingForClient, invoice.type, invoice.status, invoice.paymentMethod, invoice.items.map(item => item.name).join(' ')].join(' ').toLowerCase();
    const matches = !query || query.split(/\s+/).every(token => searchable.includes(token));
    const statusMatches = filter === 'all' || (filter === 'paid' ? invoice.status === 'Paid' : invoice.status !== 'Paid');
    return matches && statusMatches;
  }), [invoices, search, filter]);
  const total = filtered.reduce((sum, invoice) => sum + invoice.totalAmount, 0);
  return <div className="h-screen flex flex-col animate-slide-in">
    <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-border bg-card">
      <div className="flex items-center gap-3"><button onClick={onBack} className="text-sm text-muted-foreground hover:text-foreground">← Back</button><div><h1 className="heading text-base">Sales & invoices</h1><p className="text-xs text-muted-foreground">{invoices.length} invoices recorded</p></div></div>
      <div className="text-right"><div className="text-[10px] uppercase tracking-wider text-muted-foreground">Filtered sales</div><strong className="mono-num text-sm">₹{total.toLocaleString('en-IN')}</strong></div>
    </div>
    <div className="flex flex-col sm:flex-row gap-2 p-4 border-b border-border bg-white">
      <div className="relative flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search invoice or customer..." className="w-full pl-9 pr-3 py-2 border border-input text-sm" /></div>
      <div className="flex gap-1">{(['all','paid','pending'] as const).map(value => <button key={value} onClick={() => setFilter(value)} className={`px-3 py-2 rounded-lg text-xs font-semibold capitalize ${filter === value ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>{value === 'pending' ? 'Pending' : value}</button>)}</div>
    </div>
    <div className="flex-1 overflow-y-auto p-4">
      <div className="panel">
        {filtered.length ? filtered.map(invoice => <button key={invoice.id} onClick={() => setSelected(invoice)} className="invoice-row w-full text-left">
          <span className="invoice-symbol"><FileText size={17} /></span><span className="invoice-main"><strong>{invoice.invoiceNo} · {invoice.customerName || 'Walk-in customer'}</strong><small>{new Date(invoice.createdAt).toLocaleString('en-IN')} · {invoice.items.length} items · {invoice.type}</small></span><span className="invoice-total"><strong>₹{invoice.totalAmount.toLocaleString('en-IN')}</strong><small className={`status-pill ${invoice.status.toLowerCase()}`}>{invoice.status}</small></span>
        </button>) : <div className="empty-state"><span className="empty-icon"><FileText size={22} /></span><strong>No invoices found</strong><p>Try another search or change the status filter.</p></div>}
      </div>
    </div>
    {selected && <BillTemplate invoice={selected} onClose={() => setSelected(null)} />}
  </div>;
}
