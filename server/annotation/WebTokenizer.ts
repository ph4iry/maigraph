// this is going to be the client side tokenizer of a given chart.
// it essentially reverse-engineers the tokenizer of simai-sharp, but primarily focuses on matching cursor position to the ordinal position of the NoteCollection.
enum TokenType {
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

/**
 * Tokenizes simai chart notation into lexical tokens and tracks cursor positions.
 */
export class WebTokenizer {
  private current: number;
  private charIndex: number;
  private line: number;
  private start: number;
  private sequence: string;

  static SPACE = ' ';
  static EN_SPACE = '\u2002';
  static PUNCTUATION_SPACE = '\u2008';
  static IDEOGRAPHIC_SPACE = '\u3000';
  static LINE_SEPARATOR = '\u2028';
  static PARAGRAPH_SEPARATOR = '\u2029';
  static END_OF_FILE_CHAR = 'E';
  static EACH_DIVIDER_CHARS = new Set(['/', '`']);
  static DECORATOR_CHARS = new Set([
      'f',
      'b',
      'x',
      'h',
      'm',
      '!',
      '?',
      '@',
      '$',
  ]);
  static SLIDE_CHARS = new Set([
      '-',
      '>',
      '<',
      '^',
      'p',
      'q',
      'v',
      'V',
      's',
      'z',
      'w',
  ]);
  static SEPARATOR_CHARS = new Set([
      '\r',
      '\t',
      WebTokenizer.LINE_SEPARATOR,
      WebTokenizer.PARAGRAPH_SEPARATOR,
      WebTokenizer.SPACE,
      WebTokenizer.EN_SPACE,
      WebTokenizer.PUNCTUATION_SPACE,
      WebTokenizer.IDEOGRAPHIC_SPACE,
  ]);

  constructor(sequence: string) {
    this.current = 0;
    this.charIndex = 0;
    this.line = 1;
    this.start = 0;
    this.sequence = sequence;
  }

  get isAtEnd() {
    return this.current >= this.sequence.length;
  }
  /**
   * Tokenize the entire sequence
   */
  *getTokens() {
    while (!this.isAtEnd) {
      this.start = this.current;
      const nextToken = this.scanToken();
      if (nextToken) {
        yield nextToken;
      }
    }
  }
  
  scanToken() {
    this.charIndex++;
    const c = this.advance();
    switch (c) {
      case ',':
        return this.compileToken(TokenType.TimeStep);
      case '(':
        return this.compileSectionToken(TokenType.Tempo, '(', ')');
      case '{':
        return this.compileSectionToken(TokenType.Subdivision, '{', '}');
      case '[':
        return this.compileSectionToken(TokenType.Duration, '[', ']');
      case ']':
        return this.compileToken(TokenType.Duration);
      case '*':
        return this.compileToken(TokenType.SlideJoiner);
      case '|':
        if (this.peek() !== '|') {
          throw new Error(`Unexpected character '|' at line ${this.line}, char ${this.charIndex}`);
        }
        // Comment - consume until newline
        while (this.peek() !== '\n' && !this.isAtEnd) {
          this.advance();
        }
        return null;
      case '\n':
        this.line++;
        this.charIndex = 0;
        return null;
      case 'E':
        return this.compileToken(TokenType.EndOfFile);
      default:
        // Try location token
        const locationLength = this.tryScanLocationToken();
        if (locationLength > 0) {
          this.current += locationLength - 1;
          return this.compileToken(TokenType.Location);
        }
        // Decorator
        if (WebTokenizer.DECORATOR_CHARS.has(c)) {
          return this.compileToken(TokenType.Decorator);
        }
        // Slide
        const slideLength = this.isReadingSlideDeclaration();
        if (slideLength > 0) {
          this.current += slideLength - 1;
          return this.compileToken(TokenType.Slide);
        }
        // Each divider
        if (WebTokenizer.EACH_DIVIDER_CHARS.has(c)) {
          return this.compileToken(TokenType.EachDivider);
        }
        // Whitespace
        if (WebTokenizer.SEPARATOR_CHARS.has(c)) {
          return null;
        }
        throw new Error(`Unsupported syntax at line ${this.line}, char ${this.charIndex}`);
    }
  }
  tryScanLocationToken() {
    const firstLocationChar = this.peekPrevious();
    if (WebTokenizer.isButtonLocation(firstLocationChar)) {
      return 1;
    }
    if (!WebTokenizer.isSensorLocation(firstLocationChar)) {
      return 0;
    }
    const secondLocationChar = this.peek();
    if (WebTokenizer.isButtonLocation(secondLocationChar)) {
      return 2;
    }
    if (firstLocationChar === 'C') {
      return 1;
    }
    const secondCharIsEmpty = WebTokenizer.SEPARATOR_CHARS.has(secondLocationChar) ||
      secondLocationChar === '\n' ||
      secondLocationChar === '\0';
    // End of file notation
    if (firstLocationChar === WebTokenizer.END_OF_FILE_CHAR &&
      secondCharIsEmpty) {
      return 0;
    }
    throw new Error(`Unexpected character at line ${this.line}, char ${this.charIndex}`);
  }

  isReadingSlideDeclaration() {
    if (!WebTokenizer.SLIDE_CHARS.has(this.peekPrevious())) {
      return 0;
    }
    const nextChar = this.peek();
    return nextChar === 'p' || nextChar === 'q' ? 2 : 1;
  }

  compileSectionToken(tokenType: TokenType, initiator: string, terminator: string) {
    this.start++;
    while (this.peek() !== terminator) {
      if (this.isAtEnd || this.peek() === initiator) {
        throw new Error(`Unterminated section at line ${this.line}, char ${this.charIndex}`);
      }
      this.advance();
    }
    const token = this.compileToken(tokenType);
    // Consume the terminator
    this.advance();
    return token;
  }

  compileToken(type: TokenType) {
    const text = this.sequence.substring(this.start, this.current);
    return { type, text, line: this.line, charIndex: this.start, end: this.current - 1 };
  }

  static isSensorLocation(value: string) {
    return value >= 'A' && value <= 'E';
  }

  static isButtonLocation(value: string) {
    return value >= '0' && value <= '8';
  }

  advance(): string {
    return this.sequence[this.current++] || '\0';
  }

  peek(): string {
    return this.isAtEnd ? '\0' : this.sequence[this.current]!;
  }

  peekPrevious(): string {
    return this.current === 0 ? '\0' : this.sequence[this.current - 1]!;
  }

  groupTokensByNotes() {
    const groups: Array<{ tokens: {
      text: string, line: number, charIndex: number, end: number
    }[]; start: number; end: number, order: number }> = [];
    let currentGroup: {
      text: string, line: number, charIndex: number, end: number
    }[] = [];
    let groupStartIndex: number | null = null;
  
    for (const token of this.getTokens()) {
      if (!token) continue; // Skip null tokens
  
      switch (token.type) {
        // Start a new group when a subdivision, tempo designation, or timestep is encountered
        case TokenType.Subdivision:
        case TokenType.Tempo:
        case TokenType.TimeStep: {
          if (currentGroup.length > 0) {
            const groupText = Array(this.sequence.slice(groupStartIndex!, currentGroup[currentGroup.length - 1]?.end! + 1))[0];
            const openBrackets = groupText!.split('').filter(t => t === '[').length;
            const closeBrackets = groupText!.split('').filter(t => t === ']').length;
            const isUnclosedDuration = openBrackets === closeBrackets + 1;
            
            // if there is exactly one more "[" than "]" in the group atm, then the duration isn't closed and the ending bracket was consumed by the parser, meaning the ending character should add 1 to the end index of the group to include the ending bracket in the annotated result
            groups.push({
              tokens: currentGroup,
              start: groupStartIndex!,
              end: isUnclosedDuration ? currentGroup[currentGroup.length - 1]?.end! + 1 : currentGroup[currentGroup.length - 1]?.end!,
              order: groups.length, // use current number of groups as the order for each group, which corresponds to the order property of extended NoteCollections on the analyzer side
            });
            currentGroup = [];
            groupStartIndex = null;
          }
          break;
        }
  
        default: {
          // Add valid tokens to the current group
          if (currentGroup.length === 0) {
            groupStartIndex = token.charIndex; // Start of the group
          }
          currentGroup.push(token);
          break;
        }
      }
    }
  
    // Add the last group if it exists
    if (currentGroup.length > 0) {
      groups.push({
        tokens: currentGroup,
        start: groupStartIndex!,
        end: currentGroup[currentGroup.length - 1]!.end,
        order: groups.length,
      });
    }
  
    return groups;
  }
}