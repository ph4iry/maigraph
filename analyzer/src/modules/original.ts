import { MaiChart, Note, NoteCollection, NoteType } from "simai-sharp";

/** Extended note data with beat-based timing */
interface NoteWithBeats extends Note {
  beatTime: number;
  beatDuration: number;
  noteSubdivision: NoteSubdivision;
}

interface NoteSubdivision {
  type: '4th' | '8th' | '12th' | '16th' | '24th' | '32nd' | '48th' | '64th' | 'other';
  numBeats: number; // as a fraction (e.g., 0.5 for 8th note)
}

interface Trill {
  startTime: number;
  endTime: number;
  startBeat: number;
  endBeat: number;
  buttons: [string, string];
  noteCount: number;
  subdivision: string;
}

/** Convert seconds to beats based on BPM */
function secondsToBeats(seconds: number, bpm: number): number {
  return (seconds / 60) * bpm;
}

/** Determine note subdivision from beat duration */
function getNoteSubdivision(beatDuration: number): NoteSubdivision {
  const tolerance = 0.05; // Allow 5% tolerance for rounding
  
  const subdivisions: Array<[number, NoteSubdivision['type']]> = [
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

/** Extend notes with beat-based timing information */
export function analyzeChart(chart: any, bpm: number): NoteWithBeats[] {
  const notesWithBeats: NoteWithBeats[] = [];
  
  chart.noteCollections.forEach((collection: NoteCollection) => {
    collection.toArray().forEach((note: Note) => {
      const beatTime = secondsToBeats(collection.time, bpm);
      
      // Calculate duration for holds/slides
      let duration = 0;
      if (note.type === NoteType.Hold && note.length) {
        duration = note.length;
      } else if (note.slidePaths && note.slidePaths.length > 0) {
        duration = Math.max(...note.slidePaths.map(p => p.duration + p.delay));
      }
      
      const beatDuration = secondsToBeats(duration, bpm);
      
      notesWithBeats.push({
        ...note,
        beatTime,
        beatDuration,
        noteSubdivision: getNoteSubdivision(beatTime % 1), // Get subdivision from position in measure
        isEx: note.isEx ?? false, // Default to false if not provided
        isStar: note.isStar ?? false, // Default to false if not provided
        getVisibleDuration: note.getVisibleDuration ?? (() => 0), // Default to a function returning 0
        writeTo: note.writeTo ?? (() => {}), // Default to a no-op function
      });
    });
  });
  
  return notesWithBeats.sort((a, b) => a.beatTime - b.beatTime);
}

/** Get button identifier for a note */
function getButtonId(note: NoteWithBeats): string {
  return `${note.location.group}${note.location.index}`;
}

/** Detect trills in the chart */
export function detectTrillPatterns(notes: NoteWithBeats[]): Trill[] {
  const trills: Trill[] = [];
  
  // Only consider tap/touch notes for trills
  const tappableNotes = notes.filter(
    n => n.type === NoteType.Tap
  );
  
  for (let i = 0; i < tappableNotes.length - 3; i++) {
    const potentialTrill = analyzePotentialTrill(tappableNotes, i);
    
    if (potentialTrill) {
      trills.push(potentialTrill);
      // Skip past this trill to avoid overlapping detections
      i += potentialTrill.noteCount - 1;
    }
  }
  
  return trills;
}

function analyzePotentialTrill(notes: NoteWithBeats[], startIdx: number): Trill | null {
  const firstNote = notes[startIdx];
  const secondNote = notes[startIdx + 1];
  
  const button1 = getButtonId(firstNote!);
  const button2 = getButtonId(secondNote!);
  
  if (button1 === button2) return null;
  
  const spacing = secondNote!.beatTime - firstNote!.beatTime;
  const subdivision = getNoteSubdivision(spacing);
  

  if (subdivision.numBeats > 0.5) return null;
  
  // Determine minimum note count based on subdivision
  const minNotes = subdivision.numBeats <= 0.5 && subdivision.numBeats > 0.25 ? 6 : 4;
  
  // Check for alternating pattern
  let noteCount = 2;
  let expectedButton = button1;
  const tolerance = 0.1; // 10% timing tolerance
  
  for (let j = startIdx + 2; j < notes.length; j++) {
    const note = notes[j];
    const currentButton = getButtonId(note!);
    const timeSinceLast = note!.beatTime - notes![j - 1]!.beatTime;
    
    // Check if timing matches and button alternates correctly
    if (Math.abs(timeSinceLast - spacing) > tolerance) break;
    if (currentButton !== expectedButton) break;
    
    noteCount++;
    expectedButton = expectedButton === button1 ? button2 : button1;
  }
  
  if (noteCount >= minNotes) {
    const lastNote = notes[startIdx + noteCount - 1];
    return {
      startTime: firstNote!.parentCollection!.time,
      endTime: lastNote!.parentCollection!.time,
      startBeat: Math.floor(firstNote!.beatTime),
      endBeat: Math.floor(lastNote!.beatTime),
      buttons: [button1, button2],
      noteCount,
      subdivision: subdivision.type,
    };
  }
  
  return null;
}

/** Example usage */
export function analyzeChartForTrillPatterns(chart: MaiChart, bpm: number) {
  const analyzedNotes = analyzeChart(chart, bpm);
  const trills = detectTrillPatterns(analyzedNotes);
  
  console.log(`Found ${trills.length} trills`);
  trills.forEach((trill, idx) => {
    console.log(
      `Trill ${idx + 1}: ${trill.buttons.join(' and ')} | ` +
      `${trill.noteCount} notes | ${trill.subdivision} notes | ` +
      `Beats ${trill.startBeat}-${trill.endBeat} | ` +
      `Duration ${trill.startTime.toFixed(2)}s - ${trill.endTime.toFixed(2)}`
    );
  });
  // Calculate the total proportion of trilling in the chart
  const totalNotes = analyzedNotes.length;
  const trillNotes = trills.reduce((sum, trill) => sum + trill.noteCount, 0);

  const trillProportion = (trillNotes / totalNotes) * 100;

  console.log(`Total trills to chart ratio: ${trillNotes}/${totalNotes} (${trillProportion.toFixed(2)}%)`);
  return { notes: analyzedNotes, trills };
}