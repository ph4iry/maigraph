import express from "express";
import { SimaiConvert, SimaiFile } from "simai-sharp";
import cors from "cors";
import { WebTokenizer } from "./annotation/WebTokenizer";
import { Annotation } from "./annotation/Annotation";
import { TrillAnalyzer, convertToOrderedObjects } from "../analyzer/src";

const app = express();
const PORT = 3001;

// Middleware to parse JSON requests
app.use(express.json());
app.use(cors());

// Define a route to handle analysis requests
app.post("/convert", async (req, res) => {
  try {
    const { data } = req.body;

    // Validate the request body
    if (!data) {
      return res.status(400).json({ error: "Missing data in request body" });
    }

    const chartFile = SimaiFile.fromString(data);
    const chart = chartFile.toKeyValuePairs();

    // chartextension as a map
    const chartExtension: Map<string, any> = new Map();

    for (const [key, value] of Object.entries(Object.fromEntries(chart))) {
      try {
        if (key.startsWith("inote_")) { // chart difficulty simai indicator
          const deserialized = SimaiConvert.deserialize(value); // todo: convert deserialized object to a jsonable format (meaning i cant leave getter methods hanging and must perform the operations to get the actual values and put them in a new object)
          chartExtension.set(`deserialized_${key[key.length - 1]}`, {
            timingChanges: deserialized.timingChanges.map(tc => ({
              ...tc
            })),
            noteCollections: deserialized.noteCollections.map((nc, i) => ({
              order: i, // NOTE: the parentCollection to this order id
              // ...nc, // spread noteCollection level properties
              toArray: nc.toArray().map(note => ({
                parentCollection: i, // instead of a circular reference to the parent collection, we can just store the order/index of the parent collection in the note for reference
                location: note.location,
                styles: note.styles,
                appearance: note.appearance,
                type: note.type,
                length: note.length,
                slideMorph: note.slideMorph,
                isEx: note.isEx,
                isStar: note.isStar,
                slidePaths: note.slidePaths ? note.slidePaths.map(sp => ({
                  ...sp, // spread SlidePath level properties
                  segments: sp.segments.map(seg => ({
                    ...seg, // spread SlideSegment level properties
                    
                  }))
                })) : undefined
              })),
            })),
          }); 
        }
      } catch (error) {
        console.error(`Error deserializing chart for key ${key}:`, error);
      }
    }

    // combine original chart with chart extension to form enhanced chart
    const enhancedChart = {
      ...Object.fromEntries(chart),
      ...Object.fromEntries(chartExtension),
    };

    res.status(200).json({ chart: enhancedChart });
  } catch (error) {
    console.error("Error in /convert route:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.post('/tokenize', (req, res) => {
  const inputSequence = req.body.sequence;
  const tokenizer = new WebTokenizer(inputSequence);
  // const tokens = Array.from(tokenizer.getTokens());
  const groupedTokens = tokenizer.groupTokensByNotes();

  const annotations = new Annotation(inputSequence, groupedTokens);
  console.log(annotations.recolorSequence());
  res.json(groupedTokens);
});

app.post('/analyze', (req, res) => {
  const inputSequence = req.body.sequence;
  const tokenizer = new WebTokenizer(inputSequence);
  const groupedTokens = tokenizer.groupTokensByNotes();

  const chart = SimaiConvert.deserialize(inputSequence); // we can skip the file creation process because the chart itself is passed in the body when making the request
  const bpm = chart.timingChanges[0]!.tempo;

  const { orderedCollections, orderedNotes} = convertToOrderedObjects(chart.noteCollections, bpm);
  
  const trillAnalyzer = new TrillAnalyzer(chart, bpm, orderedCollections, orderedNotes); // we can pass empty arrays for orderedCollections and orderedNotes since the TrillAnalyzer constructor doesn't actually use them in its current implementation
  const trills = trillAnalyzer.analyze();
  const results = trillAnalyzer.produceResults(trills);

  const annotationsByStringIndex = results.annotations.map(([start, end]) => {
    const correspondingGroupStart = groupedTokens[start!]; // same thing as the order because group indices = group collection order
    const correspondingGroupEnd = groupedTokens[end!];

    return [
      correspondingGroupStart?.start, // start character by string index
      correspondingGroupEnd?.end, // end character by string index
    ]
  });

  res.json([
    {
      flavor: 'trill',
      annotations: annotationsByStringIndex,
      annotationDetails: annotationsByStringIndex.map(([start, end]) => {
        const textualAnnotation = inputSequence.substring(start!, end! + 1);
        return {
          text: textualAnnotation,
          start,
          end
        };
      }),
      details: {
        ...results,
        trills: trills.map(trill => ({
          ...trill,
          buttonPairs: trill.buttonPairs.map(([b1, b2]) => [b1?.toJSON(), b2?.toJSON()]), // convert button objects to strings for easier readability in the frontend
        }))
      }
    }
  ]);
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});