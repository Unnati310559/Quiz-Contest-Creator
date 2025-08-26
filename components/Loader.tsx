
import React, { useState, useEffect } from 'react';

const loadingMessages = [
    "Analyzing the document...",
    "Crafting insightful questions...",
    "Checking for educational value...",
    "Building the answer key...",
    "Finalizing the quiz...",
    "Almost ready!"
];

const Loader: React.FC = () => {
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setMessageIndex((prevIndex) => (prevIndex + 1) % loadingMessages.length);
    }, 2500);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center p-12 text-center">
      <div className="w-16 h-16 border-4 border-slate-700 border-t-blue-500 rounded-full animate-spin"></div>
      <h3 className="mt-6 text-xl font-semibold text-slate-100">Generating Your Quiz</h3>
      <p className="mt-2 text-slate-400 transition-opacity duration-500">
        {loadingMessages[messageIndex]}
      </p>
    </div>
  );
};

export default Loader;