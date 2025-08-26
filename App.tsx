import React, { useState, useCallback } from 'react';
import type { Quiz, QuizConfig } from './types';
import { generateQuizFromText } from './services/geminiService';
import FileUpload from './components/FileUpload';
import QuizDisplay from './components/QuizDisplay';
import Loader from './components/Loader';
import { LogoIcon } from './components/Icons';
import * as pdfjsLib from 'pdfjs-dist';

// Set the worker source for pdf.js
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://esm.sh/pdfjs-dist@4.5.136/build/pdf.worker.mjs';


const extractTextFromFile = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    if (file.type === 'application/pdf') {
      reader.onload = async (event) => {
        if (!event.target?.result) {
          return reject(new Error("Failed to read PDF file."));
        }
        try {
          const pdf = await pdfjsLib.getDocument(event.target.result).promise;
          let textContent = '';
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const text = await page.getTextContent();
            textContent += text.items.map(s => (s as any).str).join(' ');
          }
          resolve(textContent);
        } catch (error) {
          console.error("Error parsing PDF:", error);
          reject(new Error("Could not parse the PDF file. It might be corrupted or protected."));
        }
      };
      reader.onerror = (error) => reject(error);
      reader.readAsArrayBuffer(file);
    } else if (file.type.startsWith('text/')) {
      reader.onload = () => {
        resolve(reader.result as string);
      };
      reader.onerror = (error) => reject(error);
      reader.readAsText(file);
    } else {
        reject(new Error("Unsupported file type. Please upload a PDF, .txt, or .md file."));
    }
  });
};


const App: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [quizData, setQuizData] = useState<Quiz | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [quizConfig, setQuizConfig] = useState<QuizConfig>({
    numQuestions: 6,
    timeLimit: 10,
    difficulty: 'Medium',
    totalPoints: 100,
  });

  const handleFileChange = (selectedFile: File) => {
    setFile(selectedFile);
    setError(null);
    setQuizData(null);
  };
  
  const handleConfigChange = (newConfig: Partial<QuizConfig>) => {
    setQuizConfig(prev => ({ ...prev, ...newConfig }));
  };

  const handleGenerateQuiz = useCallback(async () => {
    if (!file) {
      setError('Please select a file first.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setQuizData(null);

    try {
      const fileText = await extractTextFromFile(file);
      if (!fileText.trim()) {
        setError('The file appears to be empty or we could not extract any text. Please try another file.');
        setIsLoading(false);
        return;
      }
      const generatedQuiz = await generateQuizFromText(fileText, quizConfig);
      setQuizData(generatedQuiz);
    } catch (err) {
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
      setError(`Failed to generate quiz. ${errorMessage} Please try again with a different file.`);
    } finally {
      setIsLoading(false);
    }
  }, [file, quizConfig]);

  const handleReset = () => {
    setFile(null);
    setQuizData(null);
    setError(null);
    setIsLoading(false);
  };

  const renderContent = () => {
    if (isLoading) {
      return <Loader />;
    }
    if (error) {
      return (
        <div className="text-center p-8 bg-red-900/20 border border-red-500/30 rounded-lg">
          <h3 className="text-xl font-semibold text-red-300">An Error Occurred</h3>
          <p className="text-red-400 mt-2">{error}</p>
          <button
            onClick={handleReset}
            className="mt-6 bg-red-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-red-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      );
    }
    if (quizData) {
      return <QuizDisplay quiz={quizData} onReset={handleReset} />;
    }
    return (
      <FileUpload
        onFileChange={handleFileChange}
        onSubmit={handleGenerateQuiz}
        isLoading={isLoading}
        selectedFile={file}
        quizConfig={quizConfig}
        onConfigChange={handleConfigChange}
      />
    );
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-200 flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 font-sans">
      <div className="w-full max-w-4xl mx-auto">
        <header className="text-center mb-8">
          <div className="flex items-center justify-center gap-4 mb-4">
            <LogoIcon className="h-12 w-12 text-blue-500" />
            <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-50 tracking-tight">
              Quiz Contest Creator
            </h1>
          </div>
          <p className="text-lg text-slate-400 max-w-2xl mx-auto">
            Upload a chapter, and let AI create a quiz contest for your students in seconds.
          </p>
        </header>
        <main className="bg-slate-800 border border-slate-700 rounded-2xl shadow-lg p-6 sm:p-10 transition-all duration-300">
          {renderContent()}
        </main>
        <footer className="text-center mt-8 text-slate-500 text-sm">
          <p>&copy; {new Date().getFullYear()} Quiz Contest Creator. Powered by Google Gemini.</p>
        </footer>
      </div>
    </div>
  );
};

export default App;