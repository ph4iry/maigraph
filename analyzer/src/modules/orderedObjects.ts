import { Location, Note, NoteAppearance, NoteCollection, NoteStyles, NoteType, SlideMorph, SlidePath } from "simai-sharp";

export class OrderedNoteCollection extends NoteCollection {
  public order: number;
  private bpm: number;

  constructor(time: number, order: number, bpm: number) {
    super(time);
    this.order = order;
    this.bpm = bpm;
  }

  toJSON() {
    return {
      ...this,
      toArray: this.toArray().map(note => {
        return new OrderedNote(note, this, this.bpm).toJSON();
      }),
      time: this.time,
      order: this.order,
    };
  }
}

export class OrderedNote {
  /**
   * Reference to the parent collection (for timing context)
   */
  public parentCollection: OrderedNoteCollection | null;
  /**
   * Position on the playfield
   */
  public location: Location;
  /**
   * Bitwise style flags (Ex, Fireworks, Mine)
   */
  public styles: NoteStyles;
  /**
   * Visual appearance override
   */
  public appearance: NoteAppearance;
  /**
   * Type of note
   */
  public type: NoteType;
  /**
   * Duration for hold notes (null for taps)
   */
  public length: number | null;
  /**
   * How slide appears (fade in or sudden)
   */
  public slideMorph: SlideMorph;
  /**
   * Slide paths attached to this note
   */
  public slidePaths: SlidePath[];
  
  /**
   * Ex note status
   */
  public isEx: boolean;
  /**
   * Star note status
   */
  public isStar: boolean;

  public visibleDuration: number;

  /**
   * Timing of the note in beats (from the start of the chart)
   */
  public beatTime: number;

  /**
   * Duration of the note in beats (for holds/slides, 0 for taps)
   */
  public beatDuration: number;
  
  public order: number;

  constructor(note: Note, parentCollection: OrderedNoteCollection | null, beatTime: number) {
    this.parentCollection = parentCollection;
    this.location = note.location;
    this.styles = note.styles;
    this.appearance = note.appearance;
    this.type = note.type;
    this.length = note.length;
    this.slideMorph = note.slideMorph;
    this.slidePaths = note.slidePaths;
    this.isEx = note.isEx;
    this.isStar = note.isStar;
    this.visibleDuration = note.getVisibleDuration();
    this.beatTime = beatTime;
    this.order = parentCollection ? parentCollection.order : 0; // Use parent collection's order or default to 0
    
    if (note.type === NoteType.Hold && note.length) {
      this.beatDuration = note.length; // i dont think its in beats but i dont have to worry about it too much
    } else {
      this.beatDuration = 0; // Taps have no duration
    }
  }

  toJSON() {
    return {
      parentCollection: this.parentCollection?.order,
      location: this.location,
      styles: this.styles,
      appearance: this.appearance,
      type: this.type,
      length: this.length,
      slideMorph: this.slideMorph,
      slidePaths: this.slidePaths,
      isEx: this.isEx,
      isStar: this.isStar,
      visibleDuration: this.visibleDuration,
      beatTime: this.beatTime,
      beatDuration: this.beatDuration,
      order: this.order,
    };
  }
}