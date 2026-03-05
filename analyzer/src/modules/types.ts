import type { OrderedNote } from "./orderedObjects";

export interface NoteSubdivision {
  type: '4th' | '8th' | '12th' | '16th' | '24th' | '32nd' | '48th' | '64th' | 'other';
  numBeats: number;
}

export interface Trill {
  startTime: number;
  endTime: number;
  startBeat: number;
  endBeat: number;
  buttonPairs: OrderedNote[][];
  noteCount: number;
  subdivision: string;
  isMoving: boolean;
  segments: TrillSegment[]; // Individual continuous segments that make up this trill
}

export interface TrillSegment {
  startIdx: number;
  endIdx: number;
  notes: OrderedNote[];
  noteCount: number;
}