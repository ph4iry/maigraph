import { useAnalysisData } from "@/context/AnalysisDataContext";
import { useChartData } from "@/context/ChartDataContext"

export default function AnalysisTrigger() {
  const { chartDifficulty, chartFile } = useChartData();
  const { analysisData, setAnalysisData } = useAnalysisData();

  const handleAnalysisRequest = async () => {
    if (!chartDifficulty) return;

    try {
      const response = await fetch("http://localhost:3001/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ sequence: chartFile[`inote_${chartDifficulty?.split('_')[1]}`] }),
      });

      if (!response.ok) {
        throw new Error("Failed to fetch analysis data");
      }

      const data = await response.json();
      setAnalysisData(data);
    } catch (error) {
      console.error("Error fetching analysis data:", error);
    }
  }

  return (
    <button className="w-full py-1.5 px-3 rounded-md bg-indigo-500 disabled:opacity-50 text-white" disabled={Boolean(!chartDifficulty)} onClick={handleAnalysisRequest}>Run analysis 🔄</button>
  )
}