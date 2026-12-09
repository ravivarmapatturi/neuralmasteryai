/**
 * 3D lessons written for a specific Learn page ("companions"). Each batch lists its lessons in
 * src/data/learnCompanions/<batch>.json as [{ slug, route, title, summary, minutes }]; the lesson file is
 * src/lessons/learn/<slug>.tsx. A companion appears at the top of its Learn page (DocLesson3D).
 */
export interface LearnCompanion { slug: string; route: string; title: string; summary: string; minutes: number }

const BATCHES = import.meta.glob('./learnCompanions/*.json', { eager: true, import: 'default' }) as Record<string, LearnCompanion[]>;
export const LEARN_COMPANIONS: LearnCompanion[] = Object.keys(BATCHES).sort().flatMap((k) => BATCHES[k]);
