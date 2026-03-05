'use client';
import { useEffect } from "react";
import { useChartData } from "@/context/ChartDataContext";
import { ChartDifficulty } from "@/utils/ChartDifficulty";
import ChartText from "./ChartText";
import ChartViewHeader from "./ChartViewHeader";
import PatternGraph from "../analysis/PatternGraph";
import AnalysisTrigger from "../analysis/AnalysisTrigger";

interface ChartViewerLayoutProps {
  chartContent: string;
}

interface ChartData {
  [key: string]: string | undefined;
}


const difficultyLabelMap = new Map<string, string>(Object.entries(ChartDifficulty.DIFFICULTY_LABELS));

export default function ChartViewerLayout({ chartContent }: ChartViewerLayoutProps) {
  const { chartFile, setChartFile, chartDifficulty } = useChartData();

  useEffect(() => {
    const fetchChartData = async () => {
      try {
      const response = await fetch("http://localhost:3001/convert", {
        method: "POST",
        headers: {
        "Content-Type": "application/json",
        },
        body: JSON.stringify({ data: chartContent }),
      });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      setChartFile(data.chart);
      console.log(data.chart);
      } catch (error) {
      console.error("Error fetching chart data:", error);
      }
    };

    fetchChartData();
  }, [chartContent]);
  
  return (
      <div className="">
        <section className="w-full bg-white p-8 sticky top-0 z-50">
          <div className="text-3xl font-bold mb-3">
            maigraph
          </div>
          <ChartViewHeader />
        </section>
        <div className="fixed top-0 pt-42 grid grid-cols-3 gap-4 w-full h-screen p-16 mb-16">
          <section className="col-span-2 overflow-scroll rounded-md">
            <div className="">
              {chartDifficulty ? (
                <div className="size-full">
                  <ChartText text={chartFile[`inote_${chartDifficulty?.split('_')[1]}`] || "No data available for this difficulty."} />
                </div>
              ) : (
                <>=
                  <ChartText text={chartContent} />
                </>
              )}
            </div>
          </section>
          <section className="col-span-1">
            <div className="space-y-4 z-50">
              <div className="p-4 rounded-md bg-white/70">
                {chartFile?.title && (
                  <h2 className="text-2xl font-semibold text-zinc-800">{chartFile?.title}</h2>
                )}
                {chartFile?.artist && (
                  <div className="mb-4">
                    <p className="text-gray-500">{chartFile?.artist}</p>
                  </div>
                )}
                <hr className="opacity-25 my-3" />
                {chartDifficulty && chartFile[`des_${chartDifficulty[chartDifficulty.length - 1]}`] && (
                  <div>
                    <h2 className="text-xl font-semibold text-gray-700">Chart Designer</h2>
                    <p className="text-gray-500">{chartFile[`des_${chartDifficulty[chartDifficulty.length - 1]}`]}</p>
                  </div>
                )}
                {/* <div>
                {chartFile && <DifficultyTabs />}
                </div> */}
              </div>
              <div className="p-4 rounded-md bg-white/70">
                <div className="mb-2">Run a chart analysis to identify patterns in this simai chart (available when a difficulty is selected)</div>
                <AnalysisTrigger />
              </div>
              <div className="p-4 rounded-md bg-white/70 text-black flex flex-col items-center">
                <div className="font-bold text-xl">Skill Graph</div>
                <div className="text-sm">not real fyi just for ui plan purposes</div>
                <PatternGraph />
              </div>
            </div>
          </section>
        </div>
      </div>
  )
}