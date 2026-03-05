import React, { createContext, useContext, useState, ReactNode } from 'react';

type AnalysisData = { flavor: string; annotations: [number, number][] }[];

interface AnalysisDataContextType {
  analysisData: AnalysisData;
  setAnalysisData: React.Dispatch<React.SetStateAction<AnalysisData>>;
}

const AnalysisDataContext = createContext<AnalysisDataContextType | undefined>(undefined);

export const AnalysisDataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [analysisData, setAnalysisData] = useState<AnalysisData>([]);

  return (
    <AnalysisDataContext.Provider value={{ analysisData, setAnalysisData }}>
      {children}
    </AnalysisDataContext.Provider>
  );
};

export const useAnalysisData = (): AnalysisDataContextType => {
  const context = useContext(AnalysisDataContext);
  if (!context) {
    throw new Error('useAnalysisData must be used within an AnalysisDataProvider');
  }
  return context;
};