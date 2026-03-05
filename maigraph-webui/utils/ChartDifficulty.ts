/**
 * Represents a chart difficulty level with associated properties and methods.
 *
 * The `ChartDifficulty` class provides utilities to work with predefined difficulty levels,
 * including their abbreviations, full names, colors, and the corresponding simai chart reference key.
 *
 * ## Example
 * ```typescript
 * const difficulty = new ChartDifficulty("lv_3");
 * console.log(difficulty.getAbbreviation()); // "ADV"
 * console.log(difficulty.getFullName()); // "ADVANCED"
 * console.log(difficulty.getColor()); // "oklch(79.5% 0.184 86.047)"
 * console.log(difficulty.getChartIdentifier()); // "inote_3"
 * ```
 */
export class ChartDifficulty {
  public static DIFFICULTY_LABELS = {
    lv_1: "EAS",
    lv_2: "BAS",
    lv_3: "ADV",
    lv_4: "EXP",
    lv_5: "MAS",
    lv_6: "Re:MAS",
    lv_7: "UTAGE",
  } as const;

  public static DIFFICULTY_COLORS = {
    lv_1: "#0187FF",
    lv_2: "oklch(72.3% 0.219 149.579)",
    lv_3: "oklch(79.5% 0.184 86.047)",
    lv_4: "oklch(63.7% 0.237 25.331)",
    lv_5: "oklch(55.8% 0.288 302.321)",
    lv_6: "#B383C1",
    lv_7: "#DC39B8",
  } as const;

  public level: keyof typeof ChartDifficulty.DIFFICULTY_LABELS;

  constructor(level: keyof typeof ChartDifficulty.DIFFICULTY_LABELS) {
    if (!ChartDifficulty.DIFFICULTY_LABELS[level]) {
      throw new Error("Invalid difficulty level");
    }

    this.level = level;
  }

  public getAbbreviation(): string {
    return ChartDifficulty.DIFFICULTY_LABELS[this.level];
  }

  public getFullName(): string {
    const fullNames: { [key in keyof typeof ChartDifficulty.DIFFICULTY_LABELS]: string } = {
      lv_1: "EASY",
      lv_2: "BASIC",
      lv_3: "ADVANCED",
      lv_4: "EXPERT",
      lv_5: "MASTER",
      lv_6: "Re:MASTER",
      lv_7: "UTAGE",
    };
    return fullNames[this.level];
  }

  public getColor(): string {
    return ChartDifficulty.DIFFICULTY_COLORS[this.level];
  }

  public getChartIdentifier(): string {
    return `inote_${this.level.split('_')[1]}`;
  }
}