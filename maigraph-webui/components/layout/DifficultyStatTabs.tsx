'use client';
import { useChartData } from "@/context/ChartDataContext";
import { useMemo, useState } from "react";

interface ChartData {
  [key: string]: string | undefined;
}

interface DifficultyTabsProps {
  chartData: ChartData;
}

const DIFFICULTY_LABELS = {
  lv_1: "EAS",
  lv_2: "BAS",
  lv_3: "ADV",
  lv_4: "EXP",
  lv_5: "MAS",
  lv_6: "Re:MAS",
  lv_7: "UTAGE",
} as const;

const difficultyColors: { [key: string]: string } = {
  lv_1: "#0187FF",
  lv_2: "oklch(72.3% 0.219 149.579)",
  lv_3: "oklch(79.5% 0.184 86.047)",
  lv_4: "oklch(63.7% 0.237 25.331)",
  lv_5: "oklch(55.8% 0.288 302.321)",
  lv_6: "#B383C1",
  lv_7: "#DC39B8",
};

export default function DifficultyTabs() {
  const { chartDifficulty, setChartDifficulty, chartFile } = useChartData();
  
  const availableDifficulties = useMemo(() => {
    return Object.keys(DIFFICULTY_LABELS).filter(
      (key) => chartFile?.[key]
    );
  }, [chartFile]);

  if (!availableDifficulties.length) return null;

  return (
    <div>
      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mb-4">
        {availableDifficulties.map((key) => {
          const isActive = chartDifficulty === key;

          return (
            <button
              key={key}
              onClick={() => setChartDifficulty(key as keyof typeof DIFFICULTY_LABELS)}
              className="px-3 py-1 rounded-md text-sm font-semibold transition"
              style={{
                backgroundColor: isActive
                  ? difficultyColors[key]
                  : "#e5e7eb",
                color: isActive ? "white" : "black",
              }}
            >
              {DIFFICULTY_LABELS[key as keyof typeof DIFFICULTY_LABELS]} {chartFile[key]}
            </button>
          );
        })}
      </div>

      {/* Content */}
      {chartDifficulty && chartFile[chartDifficulty] && (
        <pre className="p-3 bg-gray-100 rounded-md text-xs overflow-auto">
          {chartFile[chartDifficulty]}
        </pre>
      )}
    </div>
  );
}