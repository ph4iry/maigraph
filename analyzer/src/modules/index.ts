import { MaiChart, Note, NoteCollection, NoteType, SimaiConvert } from "simai-sharp";
import { OrderedNote, OrderedNoteCollection } from "./orderedObjects";

/** Convert seconds to beats based on BPM */
function secondsToBeats(seconds: number, bpm: number): number {
  return (seconds / 60) * bpm;
}

export function convertToOrderedObjects(noteCollections: NoteCollection[], bpm: number): {
  orderedNotes: OrderedNote[], orderedCollections: OrderedNoteCollection[]
} {
  
  const orderedNotes: OrderedNote[] = [];
  const orderedCollections: OrderedNoteCollection[] = [];

  noteCollections.forEach((collection, i) => {
    collection.toArray().forEach((note: Note) => {
      const beatTime = secondsToBeats(collection.time, bpm);
        
      // Calculate duration for holds/slides
      let duration = 0;
      if (note.type === NoteType.Hold && note.length) {
        duration = note.length;
      } else if (note.slidePaths && note.slidePaths.length > 0) {
        duration = Math.max(...note.slidePaths.map(p => p.duration + p.delay));
      }
  
      const parentCollection = new OrderedNoteCollection(collection.time, i, bpm);
      orderedCollections.push(parentCollection);
  
      orderedNotes.push(new OrderedNote(note, parentCollection, beatTime));
    });
  });

  return { orderedNotes, orderedCollections };
}

export { SimaiConvert } from 'simai-sharp';