import { useAnalysisData } from "@/context/AnalysisDataContext";
import { injectAnnotationsWithComponent } from "../analysis/Annotation";


export default function ChartText({ text }: { text: string }) {
  const { analysisData } = useAnalysisData();

  const highlighted = injectAnnotationsWithComponent(
    text,
    analysisData.flatMap(({ annotations }) => annotations),
    ({ children }) => {
      const parts = text.split(/({.*?})/g);
      return (
        <>
          {parts.map((part, index) =>
            part.startsWith("{") && part.endsWith("}") ? (
              <span key={index}>{part}</span>
            ) : (
              <span key={index} className="bg-red-300">
                {part}
              </span>
            )
          )}
        </>
      );
    }
  );

  return (
    <div className="">
      <div className="w-full bg-gray-50/70 font-mono p-4 rounded-md text-base/10 ">
        <pre>
          {highlighted}
        </pre>
      </div>
    </div>
  );
}