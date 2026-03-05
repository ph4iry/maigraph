import { NoteType } from "simai-sharp";
import { Analyzer } from "./analyzer";
import { type Trill, type TrillSegment } from "./types";
import type { OrderedNote } from "./orderedObjects";

/**
 * TrillAnalyzer detects trill patterns in rhythm game charts.
 * 
 * TRILL DEFINITION:
 * A trill is a rapid alternation between two buttons with consistent timing.
 * 
 * DETECTION RULES:
 * 1. Must be 8th notes or shorter (≤0.5 beats spacing)
 * 2. Minimum note counts:
 *    - 8th notes: 6+ notes minimum
 *    - 16th notes or shorter: 4+ notes minimum
 * 3. Must alternate between exactly two buttons (can be moving trills)
 * 4. Timing tolerance: 10% variance allowed
 * 5. Note types: Primarily taps, but short holds (≤0.25 beats) are treated as taps
 * 
 * TRILL MERGING:
 * Multiple trill segments can be merged into a single trill if:
 * - They are separated by 3 or fewer non-trill notes
 * - The shorter segment has 4+ notes
 * - This allows detection of trills that briefly move to other positions
 */
export class TrillAnalyzer extends Analyzer<Trill> {
  private readonly TIMING_TOLERANCE = 0.1; // 10% timing variance allowed
  private readonly MAX_GAP_FOR_MERGE = 3; // Max notes between trill segments to merge
  private readonly SHORT_HOLD_THRESHOLD = 0.25; // Holds ≤0.25 beats are treated as taps

  analyze(): Trill[] {
    // Filter notes that can be part of trills:
    // - Taps (primary)
    // - Short holds (≤0.25 beats, treated like taps)
    const trillableNotes = this.allNotes.filter(n =>
      n.type === NoteType.Tap ||
      (n.type === NoteType.Hold && n.beatDuration <= this.SHORT_HOLD_THRESHOLD)
    );

    // Step 1: Detect all individual trill segments
    const segments = this.detectTrillSegments(trillableNotes);

    // Step 2: Merge nearby segments into complete trills
    const mergedTrillIndices = this.mergeNearbySegments(segments, trillableNotes);

    // Step 3: Build final trill objects
    return this.buildTrillsFromSegments(mergedTrillIndices, trillableNotes);
  }

  private detectTrillSegments(notes: OrderedNote[]): TrillSegment[] {
    const segments: TrillSegment[] = [];

    for (let i = 0; i < notes.length - 3; i++) {
      const segment = this.analyzeSegmentAt(notes, i);

      if (segment) {
        segments.push(segment);
        i = segment.endIdx; // Skip past this segment to avoid overlapping detections
      }
    }

    return segments;
  }

  private analyzeSegmentAt(notes: OrderedNote[], startIdx: number): TrillSegment | null {
    const firstNote = notes[startIdx]!;
    const secondNote = notes[startIdx + 1]!;

    let currentButton1 = this.getButtonId(firstNote);
    let currentButton2 = this.getButtonId(secondNote);

    if (currentButton1 === currentButton2) return null;

    const spacing = secondNote.beatTime - firstNote.beatTime;
    const subdivision = this.getNoteSubdivision(spacing);

    if (subdivision.numBeats > 0.5) return null;

    const minNotes = subdivision.numBeats <= 0.5 && subdivision.numBeats > 0.25 ? 6 : 4;

    let noteCount = 2;
    let expectedButton = currentButton1;

    for (let j = startIdx + 2; j < notes.length; j++) {
      const note = notes[j]!;
      const currentButton = this.getButtonId(note);
      const prevNote = notes[j - 1]!;
      const prevButton = this.getButtonId(prevNote);
      const timeSinceLast = note.beatTime - prevNote.beatTime;

      if (Math.abs(timeSinceLast - spacing) > this.TIMING_TOLERANCE) break;

      if (currentButton === prevButton) break;

      const twoNotesAgo = j >= 2 ? this.getButtonId(notes[j - 2]!) : null;

      if (twoNotesAgo && currentButton !== twoNotesAgo) {
        currentButton1 = prevButton;
        currentButton2 = currentButton;
        expectedButton = currentButton1;
      } else {
        expectedButton = expectedButton === currentButton1 ? currentButton2 : currentButton1;
      }

      noteCount++;
    }

    if (noteCount >= minNotes) {
      return {
        startIdx,
        endIdx: startIdx + noteCount - 1,
        notes: notes.slice(startIdx, startIdx + noteCount),
        noteCount,
      };
    }

    return null;
  }

  private mergeNearbySegments(segments: TrillSegment[], notes: OrderedNote[]): TrillSegment[][] {
    if (segments.length === 0) return [];

    const merged: TrillSegment[][] = [];
    let currentGroup: TrillSegment[] = [segments[0]!];

    for (let i = 1; i < segments.length; i++) {
      const prevSegment = currentGroup[currentGroup.length - 1]!;
      const currSegment = segments[i]!;

      const gap = currSegment.startIdx - prevSegment.endIdx - 1;

      const shouldMerge =
        gap <= this.MAX_GAP_FOR_MERGE &&
        Math.min(prevSegment.noteCount, currSegment.noteCount) >= 4;

      if (shouldMerge) {
        currentGroup.push(currSegment);
      } else {
        merged.push(currentGroup);
        currentGroup = [currSegment];
      }
    }

    merged.push(currentGroup);
    return merged;
  }

  private buildTrillsFromSegments(segmentGroups: TrillSegment[][], notes: OrderedNote[]): Trill[] {
    return segmentGroups.map(group => {
      const firstSegment = group[0]!;
      const lastSegment = group[group.length - 1]!;

      const firstNote = notes[firstSegment.startIdx]!;
      const lastNote = notes[lastSegment.endIdx]!;

      const buttonPairs: OrderedNote[][] = group.map(seg => seg.notes);

      const noteCount = group.reduce((sum, seg) => sum + seg.noteCount, 0);

      const spacing = notes[firstSegment.startIdx + 1]!.beatTime - firstNote.beatTime;
      const subdivision = this.getNoteSubdivision(spacing);

      return {
        startTime: firstNote.parentCollection!.time,
        endTime: lastNote.parentCollection!.time,
        startBeat: Math.floor(firstNote.beatTime),
        endBeat: Math.floor(lastNote.beatTime),
        buttonPairs,
        noteCount,
        subdivision: subdivision.type,
        isMoving: buttonPairs.length > 1,
        segments: group,
      };
    });
  }

  asAnnotations(trills: Trill[]) {
    return trills.map(trill => {
      const startOrder = trill.buttonPairs[0]![0]!.parentCollection!.order;
      const endOrder = trill.buttonPairs[trill.buttonPairs.length - 1]![trill.buttonPairs[trill.buttonPairs.length - 1]!.length - 1]!.parentCollection!.order;

      return [startOrder, endOrder];
    });
  }
  
  produceResults(trills: Trill[]) {
    const annotations = trills.map(trill => {
      // each annotation is a tuple of [startOrder, endOrder] where startOrder and endOrder are the first and last note of a given trill's order from their parent collection.
      const startOrder = trill.buttonPairs[0]![0]!.parentCollection!.order;
      const endOrder = trill.buttonPairs[trill.buttonPairs.length - 1]![trill.buttonPairs[trill.buttonPairs.length - 1]!.length - 1]!.parentCollection!.order;

      return [startOrder, endOrder];
    });

    return {
      trills,
      annotations: annotations,
      totalTrills: trills.length,
      totalTrillNotes: trills.reduce((sum, t) => sum + t.noteCount, 0),
      averageTrillLength: trills.length > 0 ? trills.reduce((sum, t) => sum + t.noteCount, 0) / trills.length : 0,
      movingTrills: trills.filter(t => t.isMoving).length,
      staticTrills: trills.filter(t => !t.isMoving).length,
    }
  }

  printResults(trills: Trill[]): void {
    // console.log(`\nFound ${trills.length} trill patterns:`);

    // trills.forEach((trill, idx) => {
    //   const movingIndicator = trill.isMoving ? '🔄 Moving' : '📍 Static';
    //   const segmentInfo = trill.segments.length > 1
    //     ? ` (${trill.segments.length} segments merged)`
    //     : '';

    //   console.log(
    //     `Trill ${idx + 1}: ` +
    //     `${trill.noteCount} notes | ${trill.subdivision} notes | ` +
    //     `Beats ${trill.startBeat}-${trill.endBeat} | ` +
    //     `${trill.startTime.toFixed(2)}s - ${trill.endTime.toFixed(2)}s | ` +
    //     `${movingIndicator}${segmentInfo}`
    //   );
    // });

    const totalNotes = this.allNotes.length;
    const trillNotes = trills.reduce((sum, trill) => sum + trill.noteCount, 0);
    const trillProportion = (trillNotes / totalNotes) * 100;

    console.log(`\ntrill density: ${trillNotes}/${totalNotes} trillable notes (${trillProportion.toFixed(2)}%)`);
  }

  private getButtonId(note: OrderedNote): string {
    return `Button ${note.location.index + 1}`;
  }

  private getNoteSubdivision(beatDuration: number) {
    const tolerance = 0.05;

    const subdivisions: [number, string][] = [
      [1, '4th'],
      [0.5, '8th'],
      [1/3, '12th'],
      [0.25, '16th'],
      [1/6, '24th'],
      [0.125, '32nd'],
      [1/12, '48th'],
      [0.0625, '64th'],
    ];

    for (const [beats, type] of subdivisions) {
      if (Math.abs(beatDuration - beats) < tolerance) {
        return { type, numBeats: beats };
      }
    }

    return { type: 'other', numBeats: beatDuration };
  }
}
