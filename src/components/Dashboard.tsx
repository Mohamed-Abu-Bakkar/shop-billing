import { useMemo, useState } from 'react';
import type { Customer, Invoice, Item, Payment } from '@/types';
import BillTemplate from './BillTemplate';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Boxes, CalendarDays, CircleAlert, Clock3, FileText, Plus, ReceiptText, Users, Wallet } from 'lucide-react';

interface DashboardProps { invoices?: Invoice[]; items?: Item[]; customers?: Customer[]; payments?: Payment[]; customerCount: number; itemCount: number; onNavigate: (page: string) => void; }
const money = (n: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
export default function Dashboard({ invoices = [], items = [], customers = [], customerCount, itemCount, onNavigate }: DashboardProps) {
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const todayInvoices = useMemo(() => invoices.filter(i => new Date(i.createdAt).toDateString() === new Date().toDateString()), [invoices]);
  const sales = todayInvoices.reduce((s, i) => s + i.totalAmount, 0);
  const collected = todayInvoices.reduce((s, i) => s + i.paidAmount, 0);
  const outstanding = customers.reduce((s, c) => s + c.totalCredit, 0);
  const lowStock = items.filter(i => i.stock <= i.minStock);
  return <div className="dashboard-page">
    <section className="dashboard-welcome"><div><span className="eyebrow">YOUR BUSINESS AT A GLANCE</span><h2>Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'} 👋</h2><p>Here’s what’s happening at your store today.</p></div><button className="primary-action" onClick={() => onNavigate('billing')}><Plus size={18} /> Create new bill <kbd>N</kbd></button></section>
    <section className="metric-grid">
      <article className="metric-card metric-highlight"><div className="metric-top"><span>Today's sales</span><span className="metric-icon blue"><ReceiptText size={18} /></span></div><strong>{money(sales)}</strong><small><CalendarDays size={13} /> {todayInvoices.length} bills created today</small></article>
      <article className="metric-card"><div className="metric-top"><span>Collected today</span><span className="metric-icon green"><Wallet size={18} /></span></div><strong>{money(collected)}</strong><small className="positive"><ArrowUpRight size={13} /> Payments received</small></article>
      <article className="metric-card"><div className="metric-top"><span>Total outstanding</span><span className="metric-icon amber"><Clock3 size={18} /></span></div><strong>{money(outstanding)}</strong><small><ArrowDownRight size={13} /> Across {customerCount} customers</small></article>
      <article className="metric-card"><div className="metric-top"><span>Items in catalogue</span><span className="metric-icon violet"><Boxes size={18} /></span></div><strong>{itemCount.toLocaleString('en-IN')}</strong><small>{lowStock.length ? <><CircleAlert size={13} /> {lowStock.length} need restocking</> : 'Stock levels look healthy'}</small></article>
    </section>
    <section className="dashboard-main-grid">
      <div className="panel recent-panel"><div className="panel-heading"><div><span className="eyebrow">LATEST ACTIVITY</span><h3>Recent bills</h3></div><button className="text-action" onClick={() => onNavigate('reports')}>View reports <ArrowRight size={15} /></button></div>
        {invoices.length ? <div className="invoice-list">{invoices.slice(0, 7).map(inv => <button key={inv.id} className="invoice-row" onClick={() => setSelectedInvoice(inv)}><span className="invoice-symbol"><FileText size={17} /></span><span className="invoice-main"><strong>{inv.customerName || 'Walk-in customer'}</strong><small>{inv.invoiceNo} <i>·</i> {new Date(inv.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</small></span><span className="invoice-total"><strong>{money(inv.totalAmount)}</strong><small className={`status-pill ${inv.status.toLowerCase()}`}>{inv.status}</small></span><ArrowRight className="invoice-arrow" size={16} /></button>)}</div> : <div className="empty-state"><span className="empty-icon"><ReceiptText size={22} /></span><strong>No bills yet</strong><p>Create your first bill to see sales activity here.</p><button className="primary-action compact" onClick={() => onNavigate('billing')}><Plus size={16} /> Create a bill</button></div>}
      </div>
      <aside className="dashboard-side-stack">
        <div className="panel"><div className="panel-heading"><div><span className="eyebrow">SHORTCUTS</span><h3>Quick actions</h3></div></div><div className="quick-actions">
          <button onClick={() => onNavigate('billing')}><span className="quick-icon blue"><Plus size={18} /></span><span><strong>New bill</strong><small>Record a sale</small></span><ArrowRight size={15} /></button>
          <button onClick={() => onNavigate('inventory')}><span className="quick-icon violet"><Boxes size={18} /></span><span><strong>Manage inventory</strong><small>Products and stock</small></span><ArrowRight size={15} /></button>
          <button onClick={() => onNavigate('customers')}><span className="quick-icon green"><Users size={18} /></span><span><strong>Customers</strong><small>Manage relationships</small></span><ArrowRight size={15} /></button>
          <button onClick={() => onNavigate('payments')}><span className="quick-icon amber"><Wallet size={18} /></span><span><strong>Collect payment</strong><small>Update outstanding</small></span><ArrowRight size={15} /></button>
        </div></div>
        <div className="panel"><div className="panel-heading"><div><span className="eyebrow">INVENTORY HEALTH</span><h3>Low stock alerts</h3></div><button className="icon-text-action" onClick={() => onNavigate('inventory')}>View all <ArrowRight size={14} /></button></div>
          {lowStock.length ? <div className="stock-alert-list">{lowStock.slice(0, 5).map(item => <div className="stock-alert-row" key={item.id}><span><strong>{item.name}</strong><small>{item.brand || item.category}</small></span><b>{item.stock} {item.unit}</b></div>)}</div> : <div className="stock-clear"><span><Boxes size={17} /></span><p>All stocked up. No low-stock items.</p></div>}
        </div>
      </aside>
    </section>
    <div className="dashboard-footnote"><span className="status-dot" /> Live data from your store <span>·</span> Updated automatically</div>
    {selectedInvoice && <BillTemplate invoice={selectedInvoice} onClose={() => setSelectedInvoice(null)} />}
  </div>;
}
