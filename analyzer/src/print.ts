import chalk from "chalk";
import {
  Note,
  NoteCollection,
  SlidePath,
  SlideSegment,
  SlideType,
  NoteGroup,
  NoteType,
  MaiChart,
  SimaiFile,
  SimaiConvert
} from "simai-sharp";

/** Parsed simai viewer (prettified for visibility) */
export default function printChart(chart: MaiChart) {
  chart.noteCollections.forEach(collection => {
    const notes = collection.toArray().map(note => formatNote(note, collection));
    console.log(notes.join(chalk.yellowBright(' | ')));
  });
}

function formatNote(note: Note, collection: NoteCollection): string {
  const location = `${NoteGroup[note.location.group]}${note.location.index + 1}`;
  const type = NoteType[note.type];
  const ex = note.isEx ? "🛟" : "";
  const star = note.isStar ? `⭐ ${formatSlideData(note.slidePaths)}` : "";
  const time = `@ T = ${collection.time.toFixed(2)}s`;
  
  return colorize(`${location} (${type}) ${ex}${star}${time}`);
}

function formatSlideData(slidePaths?: SlidePath[]): string {
  if (!slidePaths?.length) return "";
  
  const slides = slidePaths.map(path => {
    const segments = path.segments
      .map(seg => formatSegment(seg))
      .join(" ");
    const timing = `Del: ${path.delay.toFixed(2)}s // Dur: ${path.duration.toFixed(2)}s`;
    return `${segments} ${timing}`;
  }).join(" ");
  
  return chalk.yellowBright(`{${slides}}`);
}

function formatSegment(segment: SlideSegment): string {
  const vertices = segment.vertices
    .map(v => `${NoteGroup[v.group]}${v.index + 1}`)
    .join(", ");
  return `${SlideType[segment.slideType]} vertices: ${vertices};`;
}

function colorize(text: string): string {
  const colors: Record<string, (s: string) => string> = {
    Tap: chalk.magenta,
    Touch: chalk.yellow,
    Break: chalk.red,
    ASensor: chalk.cyan,
    BSensor: chalk.cyan,
    CSensor: chalk.cyan,
    DSensor: chalk.cyan,
    ESensor: chalk.cyan,
  };
  
  return Object.entries(colors).reduce(
    (result, [keyword, color]) => result.replaceAll(keyword, color(keyword)),
    text
  );
}

// const chartTitle = "Baqeela"
// const file = new SimaiFile(`../converts/${chartTitle}/maidata.txt`);
// console.log(`TITLE: ${file.getValue('title')}`); // Get metadata
// enum Difficulties {
//   REMASTER = 'inote_6',
//   MASTER = 'inote_5',
//   EXPERT = 'inote_4',
//   ADVANCED = 'inote_3',
//   BASIC = 'inote_2',
// }
// const chartData = file.getValue(Difficulties.MASTER); // Get chart
// console.log(`DIFFICULTY: MASTER\n`)

// Parse simai chart
// const chart = SimaiConvert.deserialize(chartData!);
// printChart(chart);