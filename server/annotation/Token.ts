export declare enum TokenType {
  None = 0,
  /** Tempo change notation (BPM) */
  Tempo = 1,
  /** Subdivision change (beats per measure) */
  Subdivision = 2,
  /** Touch locations (A~E + 1~8) and tap locations (1~8) */
  Location = 3,
  /** Applies note styles and note types */
  Decorator = 4,
  /** Slide path declaration */
  Slide = 5,
  /** Duration for holds or slides */
  Duration = 6,
  /** Joins multiple slides to same parent note (*) */
  SlideJoiner = 7,
  /** Progresses time by 1 beat (,) */
  TimeStep = 8,
  /** Each divider (/ or `) */
  EachDivider = 9,
  /** End of file marker */
  EndOfFile = 10
}

/**
 * A lexical token from simai text
 */
export class Token {
  readonly type: TokenType;
  readonly lexeme: string;
  readonly line: number;
  readonly character: number;

  constructor(type: TokenType, lexeme: string, line: number, character: number) {
    this.type = type;
    this.lexeme = lexeme;
    this.line = line;
    this.character = character;
  }
}