import { createContext, type ReactNode } from 'react';

/** Step narration that a 3D movie shows inside its own frame, as a side panel. */
export interface StepNotes {
  count: string;
  title: string;
  body: ReactNode;
  takeaway?: string;
  open: boolean;
  setOpen: (open: boolean) => void;
}
export const NotesContext = createContext<StepNotes | null>(null);
