/** Data format for a data-driven 3D lesson (src/lessons/data/<slug>.json). */

export type Tone = 'good' | 'bad' | 'neutral' | 'warn';

export type Scene =
  /** Left-to-right pipeline; a packet travels through every node (optionally back). */
  | { type: 'flow'; nodes: { label: string; sub?: string; color?: string }[]; packet?: string; returnPacket?: string }
  /** Free layout of nodes (x in -4..4, y in -2..2) and edges; a packet visits `path` in order. */
  | { type: 'network'; nodes: { id: string; label: string; x: number; y: number; color?: string; sub?: string }[]; edges: [string, string, string?][]; path?: string[]; packet?: string }
  /** Items fill a container of `slots`; extra items push the oldest out. */
  | { type: 'stack'; title: string; items: { label: string; color?: string }[]; slots?: number; vertical?: boolean }
  /** Two sides compared; `good` marks the better one. */
  | { type: 'compare'; left: { title: string; items: string[]; tone?: Tone }; right: { title: string; items: string[]; tone?: Tone } }
  /** Bars grow to their values; `highlight` bars glow. */
  | { type: 'bars'; title?: string; unit?: string; bars: { label: string; value: number; highlight?: boolean }[] }
  /** Events appear one by one along a line. */
  | { type: 'timeline'; events: { label: string; tone?: Tone }[] }
  /** Stacked layers (top first); a packet goes down and (if roundtrip) back up. */
  | { type: 'layers'; layers: { label: string; sub?: string; color?: string }[]; packet?: string; roundtrip?: boolean }
  /** Array cells; each pointer walks its `path` of indices. `swaps` animate pairs of indices exchanging. */
  | { type: 'array'; values: (string | number)[]; pointers?: { name: string; path: number[]; color?: string }[]; highlight?: number[]; swaps?: [number, number][] }
  /** A tree given by parent links; `path` lights up node ids in order. */
  | { type: 'tree'; nodes: { id: string; label: string; parent?: string }[]; path?: string[] }
  /** Up to 6 cards that appear one by one. */
  | { type: 'cards'; cards: { title: string; text?: string; tone?: Tone }[] }
  /** A table of cells (max 8x8) filled in `order` (list of [row, col]). */
  | { type: 'grid'; rows: number; cols: number; cells: { r: number; c: number; label: string }[]; rowLabels?: string[]; colLabels?: string[]; order?: [number, number][] };

export interface LessonDataStep {
  title: string;
  /** Narration. Separate paragraphs with a blank line. */
  body: string;
  takeaway?: string;
  /** Captions shown in turn over the animation (2-3 short lines). */
  captions?: string[];
  scene: Scene;
}

export interface LessonData {
  slug: string;
  title: string;
  summary: string;
  minutes: number;
  track: string;
  trackOrder: number;
  moduleNumber: string;
  moduleTitle: string;
  moduleSummary?: string;
  lessonOrder: number;
  steps: LessonDataStep[];
}
