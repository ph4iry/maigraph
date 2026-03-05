import { useAnalysisData } from "@/context/AnalysisDataContext";
import { injectAnnotationsWithComponent } from "../analysis/Annotation";


export default function ChartText({ text }: { text: string }) {
  const { analysisData } = useAnalysisData();

  const highlighted = injectAnnotationsWithComponent(text, analysisData.flatMap(({ annotations }) => annotations), ({ children }) => <span className="bg-red-300">{children}</span>);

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