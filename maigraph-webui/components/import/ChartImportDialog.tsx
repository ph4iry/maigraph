'use client';
import React, { useState, useCallback } from 'react';
import { Upload, AlertCircle } from 'lucide-react';

interface FileUploadProps {
  onFileRead: (content: string, fileName: string) => void;
}

export default function FileUpload({ onFileRead }: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const processFile = useCallback((file: File) => {
    if (!file.name.endsWith('.txt')) {
      setError('Please upload a .txt file');
      return;
    }

    setError(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      onFileRead(content, file.name);
    };
    reader.onerror = () => {
      setError('Failed to read file');
    };
    reader.readAsText(file);
  }, [onFileRead]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      processFile(droppedFile);
    }
  }, [processFile]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      processFile(selectedFile);
    }
  }, [processFile]);

  return (

    <div className="w-full h-screen flex flex-col gap-5 p-8 justify-center items-center">
      <div className="text-center">
        <div className="text-4xl font-bold">welcome to maigraph!</div>
        <div>get started by uploading a chart:</div>
      </div>
      <div className="w-full max-w-4xl">
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`
            w-full border-3 border-dashed rounded-2xl p-8 text-center transition-all duration-200
            ${isDragging 
              ? 'border-purple-500 bg-purple-50 scale-105' 
              : 'border-gray-300 bg-white hover:border-purple-400 hover:bg-purple-50'
            }
          `}
        >
          <Upload className={`
            mx-auto mb-4 transition-colors
            ${isDragging ? 'text-purple-500' : 'text-gray-400'}
          `} size={32} />
          
          <h2 className="text-xl font-semibold text-gray-700 mb-1">
            Drop your maidata.txt here
          </h2>
          <p className="text-gray-500 mb-6">
            or click to browse files
          </p>

          <input
            type="file"
            accept=".txt"
            onChange={handleFileInput}
            className="hidden"
            id="file-input"
          />
          <label
            htmlFor="file-input"
            className="inline-block px-6 py-3 bg-purple-600 text-white rounded-full cursor-pointer hover:bg-purple-700 transition-colors"
          >
            Select File
          </label>

          {error && (
            <div className="mt-6 flex items-center justify-center gap-2 text-red-600">
              <AlertCircle size={20} />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}