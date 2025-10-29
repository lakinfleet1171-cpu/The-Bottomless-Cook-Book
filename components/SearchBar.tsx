import React, { useState, useEffect, useRef } from 'react';

interface SearchBarProps {
  onSearch: (query: string) => void;
  isLoading: boolean;
  onRandomSearch: () => void;
  isSuggesting: boolean;
}

// Check for browser support for the Web Speech API
const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
const isSpeechRecognitionSupported = !!SpeechRecognition;

const SearchBar: React.FC<SearchBarProps> = ({ onSearch, isLoading, onRandomSearch, isSuggesting }) => {
  const [query, setQuery] = useState('');
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  const toggleListen = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    if (!isSpeechRecognitionSupported) {
      alert("Sorry, your browser doesn't support speech recognition.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;

    recognition.continuous = false; // Stop when the user stops talking
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map((result: any) => result[0])
        .map((result) => result.transcript)
        .join('');
      setQuery(transcript);
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error:", event.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isListening) {
      recognitionRef.current?.stop();
    }
    if (query.trim()) {
      onSearch(query.trim());
    }
  };

  // Clean up recognition instance on component unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-2xl flex flex-col sm:flex-row items-center gap-2">
      <div className="relative flex-grow w-full">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={isListening ? "Listening..." : "e.g., 'Classic Chocolate Chip Cookies'"}
          disabled={isLoading || isSuggesting}
          className="w-full px-4 py-3 bg-white/70 rounded-lg shadow-sm focus:ring-2 focus:ring-amber-500 focus:outline-none transition duration-200 disabled:opacity-50 border border-stone-200 pr-12"
          aria-label="Recipe search input"
        />
        {isSpeechRecognitionSupported && (
          <button
            type="button"
            onClick={toggleListen}
            disabled={isLoading || isSuggesting}
            className={`absolute inset-y-0 right-0 flex items-center justify-center h-full w-12 text-stone-500 hover:text-amber-600 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${isListening ? 'text-red-500 animate-pulse' : ''}`}
            aria-label={isListening ? 'Stop voice search' : 'Search by voice'}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-14 0m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
          </button>
        )}
      </div>
      <div className="flex items-center gap-2 w-full sm:w-auto">
        <button
          type="submit"
          disabled={isLoading || isSuggesting}
          className="flex-grow sm:flex-grow-0 flex items-center justify-center px-5 py-3 bg-amber-500 text-white font-bold rounded-lg shadow-md hover:bg-amber-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500 transition duration-200 disabled:bg-stone-400 disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
            </svg>
          )}
          <span className="ml-2">{isLoading ? 'Finding...' : 'Find Recipe'}</span>
        </button>
        <button
          type="button"
          onClick={onRandomSearch}
          disabled={isLoading || isSuggesting}
          className="flex items-center justify-center px-5 py-3 bg-sky-500 text-white font-bold rounded-lg shadow-md hover:bg-sky-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 transition duration-200 disabled:bg-stone-400 disabled:cursor-not-allowed"
          aria-label="Get random recipe suggestions"
        >
          {isSuggesting ? (
             <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          ) : (
             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path d="M10 3a1 1 0 011 1v1.167l.781-.781a1 1 0 111.414 1.414l-2.121 2.121a1 1 0 01-1.414 0L7.53 5.8a1 1 0 111.414-1.414L9 5.167V4a1 1 0 011-1z" />
                <path d="M6 8a1 1 0 011-1h1.167l-.781.781a1 1 0 11-1.414-1.414l2.121-2.121a1 1 0 011.414 0L12.47 5.8a1 1 0 11-1.414 1.414L10.283 6.43A2 2 0 008.414 8H7a1 1 0 01-1-1z" />
                <path d="M10 17a1 1 0 01-1-1v-1.167l-.781.781a1 1 0 11-1.414-1.414l2.121-2.121a1 1 0 011.414 0L12.47 14.2a1 1 0 11-1.414 1.414l-.781-.781V16a1 1 0 01-1 1z" />
                <path d="M14 12a1 1 0 01-1 1h-1.167l.781-.781a1 1 0 111.414 1.414l-2.121 2.121a1 1 0 01-1.414 0L7.53 14.2a1 1 0 111.414-1.414l.781.781a2 2 0 001.869-1.57H13a1 1 0 011 1z" />
            </svg>
          )}
          <span className="ml-2">Inspire Me!</span>
        </button>
      </div>
    </form>
  );
};

export default SearchBar;