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
 * 4. Timing tolerance: 10% variance allowed (relative to the base spacing)
 * 5. Note types: Primarily taps, but short holds (≤0.25 beats) are treated as taps
 *
 * TRILL MERGING:
 * Multiple trill segments can be merged into a single trill if:
 * - They are separated by 2 or fewer non-trill notes
 * - The shorter segment has 4+ notes
 * - There is no timing gap longer than 1 beat between any two adjacent notes
 *   in the bridge region (prevents merging across a genuine pause)
 *
 * NOTE ON INDEXING:
 * All TrillSegment startIdx/endIdx are positions in this.allNotes (the full note
 * array), never in any filtered subset. This is critical for merge gap checks to
 * see non-trillable notes as real breakpoints.
 */
export class TrillAnalyzer extends Analyzer<Trill> {
  private readonly TIMING_TOLERANCE = 0.1;   // 10% relative variance
  private readonly MAX_GAP_NOTES    = 2;     // Max non-trill notes between segments to merge
  private readonly MAX_GAP_BEATS    = 1.0;   // Max beat gap allowed in a merge bridge
  private readonly SHORT_HOLD_THRESHOLD = 0.25;

  private isTrillable(note: OrderedNote): boolean {
    return (
      note.type === NoteType.Tap ||
      (note.type === NoteType.Hold && note.beatDuration <= this.SHORT_HOLD_THRESHOLD)
    );
  }

  analyze(): Trill[] {
    // Always work in allNotes index-space so that non-trillable notes act as
    // real breakpoints during segment detection and merge gap checking.
    const notes = this.allNotes;

    const segments    = this.detectTrillSegments(notes);
    const mergedGroups = this.mergeNearbySegments(segments, notes);
    return this.buildTrillsFromSegments(mergedGroups, notes);
  }

  // ---------------------------------------------------------------------------
  // Step 1: Find all raw trill segments
  // ---------------------------------------------------------------------------

  private detectTrillSegments(notes: OrderedNote[]): TrillSegment[] {
    const segments: TrillSegment[] = [];
    let i = 0;

    while (i < notes.length - 1) {
      // Non-trillable notes can never start a segment
      if (!this.isTrillable(notes[i]!)) {
        i++;
        continue;
      }

      const segment = this.tryBuildSegment(notes, i);
      if (segment) {
        segments.push(segment);
        i = segment.endIdx + 1; // advance past this segment
      } else {
        i++;
      }
    }

    return segments;
  }

  /**
   * Attempts to build a trill segment starting at `startIdx` in allNotes.
   * Returns null if no valid trill starts here.
   *
   * Only trillable notes participate in the trill pattern. Any non-trillable
   * note encountered while walking forward immediately ends the segment, since
   * it represents a real interruption in the chart.
   *
   * Indices on the returned segment refer to positions in allNotes.
   */
  private tryBuildSegment(notes: OrderedNote[], startIdx: number): TrillSegment | null {
    // Find the second trillable note to establish base spacing.
    // Skip nothing — a non-trillable note immediately after startIdx breaks the segment.
    let secondIdx = startIdx + 1;
    while (secondIdx < notes.length && !this.isTrillable(notes[secondIdx]!)) secondIdx++;
    if (secondIdx >= notes.length) return null;

    // Any non-trillable note between the first two trillable notes breaks the segment
    if (secondIdx !== startIdx + 1) return null;

    const baseSpacing = notes[secondIdx]!.beatTime - notes[startIdx]!.beatTime;

    // Rule 1: must be 8th note or shorter
    if (baseSpacing > 0.5) return null;

    const tolerance = baseSpacing * this.TIMING_TOLERANCE;

    // Rule 2: minimum note count depends on subdivision
    const minNotes = baseSpacing > 0.25 ? 6 : 4; // 8th notes need 6; 16th or faster need 4

    let buttonA = this.getButtonId(notes[startIdx]!);
    let buttonB = this.getButtonId(notes[secondIdx]!);
    if (buttonA === buttonB) return null;

    let endIdx       = secondIdx;
    let noteCount    = 2;
    let prevTrillIdx = startIdx;  // index of the note two trill-steps ago
    let curTrillIdx  = secondIdx; // index of the most recently accepted trill note

    for (let j = secondIdx + 1; j < notes.length; j++) {
      const note = notes[j]!;

      // A non-trillable note in the middle ends the segment immediately
      if (!this.isTrillable(note)) break;

      const spacing    = note.beatTime - notes[curTrillIdx]!.beatTime;
      const button     = this.getButtonId(note);
      const lastButton = this.getButtonId(notes[curTrillIdx]!);

      // (a) Timing must remain consistent relative to base spacing
      if (Math.abs(spacing - baseSpacing) > tolerance) break;

      // (b) Same button twice in a row is never valid
      if (button === lastButton) break;

      // (c) Button must be one of the two active buttons, or a valid moving-trill
      //     shift: the new button replaces whichever of buttonA/B was played two
      //     trill-steps ago (i.e. the one that "should" repeat next but is moving).
      if (button !== buttonA && button !== buttonB) {
        const twoBackButton = this.getButtonId(notes[prevTrillIdx]!);
        if (buttonA === twoBackButton) {
          buttonA = button;
        } else if (buttonB === twoBackButton) {
          buttonB = button;
        } else {
          break;
        }
      }

      prevTrillIdx = curTrillIdx;
      curTrillIdx  = j;
      endIdx       = j;
      noteCount++;
    }

    if (noteCount < minNotes) return null;

    // Collect only the trillable notes within [startIdx, endIdx] for buttonPairs
    // downstream. Indices on the segment itself remain in allNotes space.
    const segmentNotes = notes
      .slice(startIdx, endIdx + 1)
      .filter(n => this.isTrillable(n));

    return {
      startIdx,
      endIdx,
      notes: segmentNotes,
      noteCount,
    };
  }

  // ---------------------------------------------------------------------------
  // Step 2: Merge nearby segments
  // ---------------------------------------------------------------------------

  /**
   * Groups segments that are close enough to merge into a single trill.
   *
   * Merge conditions (ALL must be true):
   * - Gap is ≤ MAX_GAP_NOTES notes in allNotes between the two segments
   * - The smaller of the two segments has ≥ 4 notes
   * - No consecutive pair of notes in the bridge exceeds MAX_GAP_BEATS
   *   (guards against merging across a genuine pause or time signature gap)
   */
  private mergeNearbySegments(segments: TrillSegment[], notes: OrderedNote[]): TrillSegment[][] {
    if (segments.length === 0) return [];

    const groups: TrillSegment[][] = [];
    let currentGroup: TrillSegment[] = [segments[0]!];

    for (let i = 1; i < segments.length; i++) {
      const prev = currentGroup[currentGroup.length - 1]!;
      const curr = segments[i]!;

      if (this.canMerge(prev, curr, notes)) {
        currentGroup.push(curr);
      } else {
        groups.push(currentGroup);
        currentGroup = [curr];
      }
    }

    groups.push(currentGroup);
    return groups;
  }

  private canMerge(prev: TrillSegment, curr: TrillSegment, notes: OrderedNote[]): boolean {
    // Gap is measured in allNotes positions, so non-trillable notes count here
    const gapNoteCount = curr.startIdx - prev.endIdx - 1;
    if (gapNoteCount > this.MAX_GAP_NOTES) return false;

    if (Math.min(prev.noteCount, curr.noteCount) < 4) return false;

    // Walk every consecutive pair from the last note of prev through to the
    // first note of curr (inclusive) and reject if any gap exceeds 1 beat.
    // Because indices are in allNotes space, this correctly sees all notes
    // including non-trillable ones that sit in the bridge.
    for (let j = prev.endIdx; j < curr.startIdx; j++) {
      const gap = notes[j + 1]!.beatTime - notes[j]!.beatTime;
      if (gap > this.MAX_GAP_BEATS) return false;
    }

    return true;
  }

  // ---------------------------------------------------------------------------
  // Step 3: Build Trill objects
  // ---------------------------------------------------------------------------

  private buildTrillsFromSegments(segmentGroups: TrillSegment[][], notes: OrderedNote[]): Trill[] {
    return segmentGroups.map(group => {
      const firstSegment = group[0]!;
      const lastSegment  = group[group.length - 1]!;

      const firstNote = notes[firstSegment.startIdx]!;
      const lastNote  = notes[lastSegment.endIdx]!;

      // Base spacing from the first two notes of the first segment
      const baseSpacing = notes[firstSegment.startIdx + 1]!.beatTime - firstNote.beatTime;
      const subdivision = this.getNoteSubdivision(baseSpacing);

      // One sub-array of trillable notes per segment
      const buttonPairs: OrderedNote[][] = group.map(seg => seg.notes);

      // noteCount is only trill-participating notes; gap notes are excluded
      const noteCount = group.reduce((sum, seg) => sum + seg.noteCount, 0);

      return {
        startTime:  firstNote.parentCollection!.time,
        endTime:    lastNote.parentCollection!.time,
        startBeat:  Math.floor(firstNote.beatTime),
        endBeat:    Math.floor(lastNote.beatTime),
        buttonPairs,
        noteCount,
        subdivision: subdivision.type,
        isMoving:   group.some(seg => this.segmentIsMoving(seg)),
        segments:   group,
      };
    });
  }

  /** A segment is "moving" if its trillable notes involve more than two distinct buttons. */
  private segmentIsMoving(seg: TrillSegment): boolean {
    const buttons = new Set(seg.notes.map(n => this.getButtonId(n)));
    return buttons.size > 2;
  }

  // ---------------------------------------------------------------------------
  // Output helpers
  // ---------------------------------------------------------------------------

  asAnnotations(trills: Trill[]) {
    return trills.map(trill => {
      const first    = trill.buttonPairs[0]![0]!;
      const lastPair = trill.buttonPairs[trill.buttonPairs.length - 1]!;
      const last     = lastPair[lastPair.length - 1]!;
      return [first.parentCollection!.order, last.parentCollection!.order];
    });
  }

  produceResults(trills: Trill[]) {
    const annotations = this.asAnnotations(trills);
    const trillNotes  = trills.reduce((sum, t) => sum + t.noteCount, 0);

    return {
      trills,
      annotations,
      totalTrills:        trills.length,
      totalTrillNotes:    trillNotes,
      averageTrillLength: trills.length > 0 ? trillNotes / trills.length : 0,
      movingTrills:       trills.filter(t => t.isMoving).length,
      staticTrills:       trills.filter(t => !t.isMoving).length,
    };
  }

  printResults(trills: Trill[]): void {
    const totalNotes = this.allNotes.length;
    const trillNotes = trills.reduce((sum, t) => sum + t.noteCount, 0);
    const trillPct   = ((trillNotes / totalNotes) * 100).toFixed(2);
    console.log(`\ntrill density: ${trillNotes}/${totalNotes} trillable notes (${trillPct}%)`);
  }

  // ---------------------------------------------------------------------------
  // Private utilities
  // ---------------------------------------------------------------------------

  private getButtonId(note: OrderedNote): string {
    return `Button ${note.location.index + 1}`;
  }

  private getNoteSubdivision(beatDuration: number) {
    const tolerance = 0.05;
    const subdivisions: [number, string][] = [
      [1,      '4th' ],
      [0.5,    '8th' ],
      [1/3,    '12th'],
      [0.25,   '16th'],
      [1/6,    '24th'],
      [0.125,  '32nd'],
      [1/12,   '48th'],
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