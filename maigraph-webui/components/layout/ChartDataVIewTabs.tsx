'use client';
import { useEffect, useState } from "react";
import ChartText from "./ChartText";
import { useChartData } from "@/context/ChartDataContext";
import { ChartDifficulty } from "@/utils/ChartDifficulty";
import ChartViewHeader from "./ChartViewHeader";

interface ChartData {
  [key: string]: string | undefined;
}

interface ChartDataViewTabsProps {
  chartData: ChartData;
  chartContent: string;
}

export default function ChartDataViewTabs({ chartData, chartContent }: ChartDataViewTabsProps) {
  const { chartDifficulty, setChartDifficulty } = useChartData();

  const selectedDifficulty = chartDifficulty ? new ChartDifficulty(chartDifficulty) : null;

  // if (chartDifficulty) {
  //   setSelectedDifficulty(new ChartDifficulty(chartDifficulty));
  // } else {
  //   setSelectedDifficulty(null);
  // }

  {/* these are tabs where the full chart file is the deselected state; the selected states are each difficulty of the chart, which will show the note data for that difficulty only. this is to allow users to easily compare the different difficulties and see how they differ from each other. */}
  return (
    <section className="flex flex-col h-full gap-2">
      

      {/* DIFFICULTY HEADER ON CHART VIEW */}
      <div>
        
      </div>
    </section>
  )
}