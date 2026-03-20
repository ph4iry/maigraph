import chalk from 'chalk';
import { NoteType, Note, SimaiConvert, SimaiFile, SlidePath, NoteCollection, SlideSegment, SlideType, NoteGroup } from 'simai-sharp';
import printChart from './print';
import { TrillAnalyzer } from './modules/trills';
import { convertToOrderedObjects } from './modules';

// const file = new SimaiFile(`./maidata.txt`);

// const chartData = file.getValue('inote_6');
// const chart = SimaiConvert.deserialize(chartData!);
// const bpm = chart.timingChanges[0]!.tempo;

// console.log(chalk.cyan.bold(`${file.getValue('title')}`), '|', `bpm: ${bpm}`, '|', `total collections: ${chart.noteCollections.length}\n`);
// // console.log(`bpm: ${bpm}`);
// // console.log(`total collections: ${chart.noteCollections.length}\n`);

// const { orderedCollections, orderedNotes} = convertToOrderedObjects(chart.noteCollections, bpm);
// const trillAnalyzer = new TrillAnalyzer(chart, bpm, orderedCollections, orderedNotes);
// const trills = trillAnalyzer.analyze();

// // Optional: Additional custom analysis
// if (trills.length > 0) {
//   console.log(chalk.green.bold('insights:'));
  
//   const movingTrillCount = trills.filter(t => t.isMoving).length;
//   const staticTrillCount = trills.filter(t => !t.isMoving).length;
//   const avgTrillLength = trills.reduce((sum, t) => sum + t.noteCount, 0) / trills.length;
  
//   console.log(chalk.gray(`moving trills: ${movingTrillCount}`));
//   console.log(chalk.gray(`static trills: ${staticTrillCount}`));
//   trillAnalyzer.printResults(trills);
//   console.log(`average trill length: ${chalk.bold(`${avgTrillLength.toFixed(1)} notes`)}`);
  
//   // Find the longest trill
//   const longestTrill = trills.reduce((max, t) => t.noteCount > max.noteCount ? t : max);
//   const longestDisplay = longestTrill.buttonPairs
//     .map(([b1, b2]) => `${b1!.location.index + 1} to ${b2!.location.index}`)
//     .join(' -> ');

//   trills.forEach((t, i) => {
//     const display = t.buttonPairs
//       .map(([b1, b2]) => `${b1!.location.index + 1} to ${b2!.location.index}`)
//       .join(' -> ');

//     console.log(chalk.gray(`trill #${i + 1}: ${display} (${t.noteCount} notes)${t.isMoving ? ' [moving]' : ''}`));

//     t.segments.forEach((segment, j) => {
//       segment.notes.forEach((note, k) => {
//         console.log(chalk.gray(`  segment ${j + 1}, note ${k + 1}: button ${note.location.index + 1} ${NoteType[note.type]} at beat ${note.beatTime.toFixed(2)}`));
//       });
//     });
    
//   });
  
//   console.log(`longest trill: noteCollection #${longestTrill.buttonPairs[0]![0]!.parentCollection!.order} to #${longestTrill.buttonPairs[longestTrill.buttonPairs.length - 1]![1]!.parentCollection!.order} ${chalk.bold(`(${longestTrill.noteCount} notes)`)}`);
// }

export { SimaiConvert, SimaiFile, convertToOrderedObjects, TrillAnalyzer };