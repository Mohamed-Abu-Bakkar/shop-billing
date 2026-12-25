import { useCallback, useEffect, useRef, useState } from 'react';
import { useAction, useMutation, useQuery } from 'convex/react';
import { api } from '@convex/_generated/api';
import { Client, Customer, Invoice, InvoiceItem, Item, PaymentMethod } from '@/types';
import { generateId } from '@/lib/id';
import { toast } from 'sonner';
import BillTemplate from './BillTemplate';
import { LoadingButton } from './ui/loading-button';

interface BillingScreenProps {
  onBack: () => void;
  items?: Item[];
  customers?: Customer[];
  invoices?: Invoice[];
  payments?: any[];
}

const normalizeItemText = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[“”″]/g, '"');
const matchesItemSearch = (query: string, fields: string[]) => {
  const rawQuery = normalizeItemText(query).trim();
  if (!rawQuery) return true;
  // An explicitly quoted inch measurement is a complete size token, not a loose digit.
  const inchPattern = /(^|[^\d/])(\d+(?:\s+\d+)?(?:\/\d+)?)\s*(?:"|in\b|inch(?:es)?\b)/g;
  const measurements = [...rawQuery.matchAll(inchPattern)].map(match => match[2].replace(/\s+/g, ''));
  const remainingQuery = rawQuery.replace(inchPattern, ' ').replace(/["“”″]/g, ' ').replace(/\s+/g, ' ').trim();
  const haystack = normalizeItemText(fields.join(' '));
  for (const measurement of measurements) {
    const exactInch = new RegExp('(^|[^\\d/])' + measurement + '\\s*(?:"|in\\b|inch(?:es)?\\b)', 'i');
    if (!exactInch.test(haystack)) return false;
  }
  const tokens = remainingQuery.split(/\s+/).filter(Boolean);
  return tokens.every(token => haystack.includes(token));
};
