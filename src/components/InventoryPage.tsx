import { useEffect, useState } from 'react';
import { useMutation, useQuery } from 'convex/react';
import { Item, Category, Unit } from '@/types';
import { generateId } from '@/lib/id';
import { api } from '@convex/_generated/api';
import { toast } from 'sonner';
import { LoadingButton } from './ui/loading-button';
import { Pencil, Trash2 } from 'lucide-react';

interface InventoryPageProps {
  onBack: () => void;
  initialSearch?: string;
}

const CATEGORIES: Category[] = ['Wire', 'Switch', 'Bulb', 'Fan', 'Motor', 'PVC', 'MCB', 'Other'];
const UNITS: Unit[] = ['pc', 'mtr', 'box', 'pkt'];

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
