'use client';
import { useChartData } from "@/context/ChartDataContext";
import { ChartDifficulty } from "@/utils/ChartDifficulty";
import { useState } from "react";

export default function ChartViewHeader() {
  const { chartDifficulty, chartFile, setChartDifficulty } = useChartData();
  
  return (
      // LEVEL HEADER (select difficulty) */}
      <div className="flex items-center gap-4 bg-white z-50">
        <button
          className={`px-4 py-2 rounded-full text-sm ${chartDifficulty === null ? "bg-blue-500 text-white" : "bg-gray-200"}`}
          onClick={() => setChartDifficulty(null)}
        >
          Full File
        </button>
        {chartFile && Object.keys(ChartDifficulty.DIFFICULTY_LABELS).map((key) => {
          const diffToRender = new ChartDifficulty(key as keyof typeof ChartDifficulty.DIFFICULTY_LABELS);
          
          return (
          chartFile[key] &&
          <button
            key={key}
            className={`px-4 py-2 rounded-full text-sm ${
              chartDifficulty === key ? "font-bold" : ""
            }`}
            style={{
              backgroundColor: chartDifficulty === key ? diffToRender?.getColor() : "#e5e7eb",
              color: chartDifficulty === key ? "#fff" : "#000",
            }}
            onClick={() => setChartDifficulty(chartDifficulty === key ? null : key as keyof typeof ChartDifficulty.DIFFICULTY_LABELS)}
          >
            {diffToRender.getAbbreviation()} {chartFile[key]}
          </button>
        )})}
      </div>
  );
}