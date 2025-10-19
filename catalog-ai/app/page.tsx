"use client";

import { useState } from "react";
import dynamic from 'next/dynamic';
import InputForm from "@/components/InputForm";
import LoadingSpinner from "@/components/LoadingSpinner";

const DynamicResultDisplay = dynamic(
  () => import('@/components/ResultDisplay'),
  {
    ssr: false,
    loading: () => <LoadingSpinner />
  }
);

export type AppState = 'INPUT' | 'LOADING' | 'RESULT';

export interface ResultData {
  imageUrl: string;
  title: string;
  bullets?: string[];
  description: string;
  tags?: string[];
  searchTerms?: string[];
  [key: string]: string | string[] | undefined | null;
}

export default function HomePage() {
  const [appState, setAppState] = useState<AppState>('INPUT');
  const [results, setResults] = useState<ResultData[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (formData: FormData) => {
    setAppState('LOADING');
    setError(null);

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.details || 'API request failed');
      }

      const resultData: ResultData[] = await response.json();
      setResults(resultData);
      setAppState('RESULT');

    } catch (e: unknown) {
      console.error(e);
      if (e instanceof Error) {
        setError(e.message);
      } else {
        setError('An unexpected error occurred.');
      }
      setAppState('INPUT');
    }
  };

  const handleReset = () => {
    setAppState('INPUT');
    setResults(null);
    setError(null);
  };

  const renderContent = () => {
    switch (appState) {
      case 'LOADING':
        return <LoadingSpinner />;
      case 'RESULT':
        return results && results.length > 0 ? <DynamicResultDisplay results={results} onReset={handleReset} /> : <LoadingSpinner />;
      case 'INPUT':
      default:
        return <InputForm onSubmit={handleSubmit} error={error} />;
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col font-sans">
      <header className="sticky top-0 z-10 w-full border-b border-gray-200 bg-white/80 backdrop-blur-md">
        <div className="mx-auto w-full max-w-3xl px-4">
          <div className="flex h-14 items-center">
            <h1 className="text-xl font-bold tracking-tight text-text-main">
              Catalog AI
            </h1>
          </div>
        </div>
      </header>
      <main className="flex-1 px-4 py-8">
        <div className="mx-auto w-full max-w-3xl">
          {renderContent()}
        </div>
      </main>
    </div>
  );
}
