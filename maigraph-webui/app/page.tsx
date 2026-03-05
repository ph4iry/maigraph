'use client';
import ChartImportDialog from "@/components/import/ChartImportDialog";
import ChartViewerLayout from "@/components/layout/ChartViewerLayout";
import { AnalysisDataProvider } from "@/context/AnalysisDataContext";
import { ChartDataProvider, useChartData } from "@/context/ChartDataContext";
import { useState } from "react";

export default function Home() {
  const [fileContent, setFileContent] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const onFileRead = (content: string, fileName: string) => {
    setFileContent(content); // Update state with file content
    setFileName(fileName);   // Update state with file name
  };

  return (
    <ChartDataProvider><AnalysisDataProvider>
      <div className="font-sans relative h-fit">
        <div className="h-screen w-screen fixed z-0 bg-[url(/background.png)] bg-no-repeat bg-cover bg-center" />
        {/* <div className="py-8 bg-white mb-3 flex w-full justify-between item-center sticky top-0">
          {fileContent && (
            <div>
              <button className="block px-6 py-3 bg-purple-600 text-white rounded-full cursor-pointer hover:bg-purple-700 transition-colors" onClick={() => {
                setFileContent(null);
                setFileName(null);
              }}>Start over</button>
            </div>
          )}
        </div> */}

        <main className="w-full relative">
          {!fileContent && (
            <ChartImportDialog onFileRead={onFileRead} />
          )}
          {fileContent && (
            <ChartViewerLayout chartContent={fileContent} />
          )}
        </main>
      </div>
    </AnalysisDataProvider></ChartDataProvider>
  );
}
