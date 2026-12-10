/**
 * "I was asked this in an interview" stars. Reuses the page-loves counter (same Firestore rules:
 * one vote per account, counter moves by exactly 1) under the id `asked__<questionId>`.
 * The "Most asked" list ranks questions by these counts; a seed list keeps it useful before votes arrive.
 */
import { useEffect, useState } from 'react';
import type { Firestore } from 'firebase/firestore';
import { pageIdFor } from './pageLoves';

/** Route-like key handed to the page-loves helpers (pageIdFor turns it into `asked__<id>`). */
export const askedRoute = (questionId: string) => `asked/${questionId.replace(/[/:]/g, '_')}`;
const PREFIX = 'asked__';

async function fb() {
  const [{ db }, fs] = await Promise.all([import('./firebase'), import('firebase/firestore')]);
  return { db: db as Firestore, fs };
}

/** Live star counts for every question that has at least one star, keyed by the askedRoute's page id. */
export function useAskedCounts() {
  const [counts, setCounts] = useState<Map<string, number>>(new Map());
  useEffect(() => {
    let off: (() => void) | undefined;
    let dead = false;
    fb().then(({ db, fs }) => {
      if (dead) return;
      const q = fs.query(fs.collection(db, 'pageLoves'), fs.orderBy('count', 'desc'), fs.limit(500));
      off = fs.onSnapshot(q, (snap) => {
        const m = new Map<string, number>();
        snap.forEach((d) => { if (d.id.startsWith(PREFIX)) m.set(d.id, (d.data().count as number) ?? 0); });
        setCounts(m);
      }, () => {});
    }).catch(() => {});
    return () => { dead = true; off?.(); };
  }, []);
  return counts;
}

export const askedCountFor = (counts: Map<string, number>, questionId: string) => counts.get(pageIdFor(askedRoute(questionId))) ?? 0;
