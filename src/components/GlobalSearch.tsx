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
const matchesItem = (query: string, fields: unknown[]) => {
  const rawQuery = normalizeItemText(query).trim();
  if (!rawQuery) return false;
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
