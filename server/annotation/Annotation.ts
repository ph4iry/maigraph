import chalk from 'chalk';

export class Annotation {
  private sequence: string;
  private tokenGroups: Array<{ tokens: any[]; start: number; end: number }>;

  constructor(sequence: string, tokenGroups: Array<{ tokens: any[]; start: number; end: number }>) {
    this.sequence = sequence;
    this.tokenGroups = tokenGroups;
  }

  recolorSequence(): string {
    let coloredSequence = "";
    let currentIndex = 0;

    this.tokenGroups.forEach((group, index) => {
      const { start, end } = group;

      // Add uncolored text before the group
      if (currentIndex < start) {
        coloredSequence += this.sequence.slice(currentIndex, start);
      }

      // Add the colored group
      const groupText = this.sequence.slice(start, end + 1);
      const color = index % 2 === 0 ? chalk.cyan : chalk.magenta;
      coloredSequence += color(groupText);

      // Update the current index
      currentIndex = end + 1;
    });

    // Add any remaining uncolored text after the last group
    if (currentIndex < this.sequence.length) {
      coloredSequence += this.sequence.slice(currentIndex);
    }

    return coloredSequence;
  }
}