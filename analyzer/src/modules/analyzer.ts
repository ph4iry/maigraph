import { MaiChart, NoteCollection, Note, Location, NoteAppearance, NoteStyles, NoteType, SlideMorph, SlidePath } from "simai-sharp";
import type { OrderedNote, OrderedNoteCollection } from "./orderedObjects";



/**
 * Abstract base class for chart pattern analyzers.
 * Provides common functionality for analyzing rhythm game charts.
 */
export abstract class Analyzer<T> {
  protected chart: MaiChart;
  protected bpm: number;
  protected noteCollections: OrderedNoteCollection[];
  protected allNotes: OrderedNote[];

  constructor(chart: MaiChart, bpm: number, noteCollections: OrderedNoteCollection[], allNotes: OrderedNote[]) {
    this.chart = chart;
    this.bpm = bpm;
    this.noteCollections = noteCollections;
    this.allNotes = allNotes;
  }

  /**
   * Main analysis method to be implemented by subclasses.
   * @returns Array of detected patterns
   */
  abstract analyze(): T[];

  /**
   * Optional method to print analysis results.
   * @param results The results from analyze()
   */
  abstract printResults(results: T[]): void;
}