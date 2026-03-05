import React, { createContext, ReactNode, useContext, useState } from "react";

const DIFFICULTY_LABELS = {
  lv_1: "EAS",
  lv_2: "BAS",
  lv_3: "ADV",
  lv_4: "EXP",
  lv_5: "MAS",
  lv_6: "Re:MAS",
  lv_7: "UTAGE",
} as const;

type ChartDataContextType = {
  chartDifficulty: keyof typeof DIFFICULTY_LABELS | null;
  setChartDifficulty: (difficulty: keyof typeof DIFFICULTY_LABELS | null) => void;
  chartFile: { [key: string]: string | undefined };
  setChartFile: (file: { [key: string]: string | undefined }) => void;
};

type ChartFile = {
  [key: string]: string | undefined;
}

const ChartDataContext = createContext<ChartDataContextType | undefined>(undefined);

export const ChartDataProvider = ({ children }: { children: ReactNode}) => {
  const [chartDifficulty, setChartDifficulty] = useState<keyof typeof DIFFICULTY_LABELS | null>(null);


  const [
    chartFile,
    setChartFile]: [ChartFile, (c: ChartFile) => void] = useState<ChartFile>(null!);

  return (
    <ChartDataContext.Provider value={{ chartDifficulty, setChartDifficulty, chartFile, setChartFile }}>
      {children}
    </ChartDataContext.Provider>
  );
};

export const useChartData = () => {
  const context = useContext(ChartDataContext);
  if (!context) {
    throw new Error("useChartDifficulty must be used within a ChartDifficultyProvider");
  }
  return context;
};