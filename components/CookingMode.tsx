
import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { Recipe } from '../types';
import { getChatResponse } from '../services/geminiService';

interface CookingModeProps {
    recipe: Recipe;
    onExit: () => void;
}

const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
const isSpeechSupported = !!SpeechRecognition && 'speechSynthesis' in window;

type CommandStatus = 'listening' | 'processing' | 'speaking' | 'error';

const CookingMode: React.FC<CookingModeProps> = ({ recipe, onExit }) => {
    const [currentStep, setCurrentStep] = useState(0);
    const [commandStatus, setCommandStatus] = useState<CommandStatus>('listening');
    const [statusText, setStatusText] = useState('Say "next step" or "Hey Chef..."');
    
    const recognitionRef = useRef<any>(null);
    const wakeLockRef = useRef<any>(null);
    const isMountedRef = useRef(true);

    // --- Screen Wake Lock ---
    useEffect(() => {
        isMountedRef.current = true;
        const requestWakeLock = async () => {
            if ('wakeLock' in navigator) {
                try {
                    wakeLockRef.current = await (navigator as any).wakeLock.request('screen');
                    console.log('Screen Wake Lock is active.');
                } catch (err: any) {
                    console.warn(`Could not acquire screen wake lock: ${err.message}. The screen may dim automatically.`);
                }
            }
        };

        requestWakeLock();

        return () => {
            isMountedRef.current = false;
            if (wakeLockRef.current) {
                wakeLockRef.current.release()
                    .then(() => {
                        console.log('Screen Wake Lock released.');
                        wakeLockRef.current = null;
                    });
            }
        };
    }, []);

    const speak = useCallback((text: string) => {
        return new Promise<void>((resolve) => {
            setCommandStatus('speaking');
            setStatusText('Chef is speaking...');
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.onend = () => {
                resolve();
            };
            window.speechSynthesis.cancel();
            window.speechSynthesis.speak(utterance);
        });
    }, []);

    const handleNext = useCallback(() => {
        setCurrentStep(prev => Math.min(prev + 1, recipe.instructions.length - 1));
        setCommandStatus('processing');
        setStatusText('Got it!');
        setTimeout(() => setCommandStatus('listening'), 1000);
    }, [recipe.instructions.length]);

    const handlePrev = useCallback(() => {
        setCurrentStep(prev => Math.max(prev - 1, 0));
        setCommandStatus('processing');
        setStatusText('Got it!');
        setTimeout(() => setCommandStatus('listening'), 1000);
    }, []);
    
    const handleChefQuestion = useCallback(async (transcript: string) => {
        const question = transcript.split("hey chef")[1]?.trim();
        if (!question) {
            setCommandStatus('error');
            setStatusText("Didn't catch that. Please repeat your question after 'Hey Chef'.");
            setTimeout(() => setCommandStatus('listening'), 2000);
            return;
        };

        setCommandStatus('processing');
        setStatusText('Chef is thinking...');

        try {
            const contextMessage = `Context: I'm on step ${currentStep + 1} of "${recipe.recipeName}". The instruction is: "${recipe.instructions[currentStep]}". My question is: ${question}`;
            const responseText = await getChatResponse([{ role: 'user', text: contextMessage }], recipe);
            await speak(responseText);
        } catch (error) {
            console.error("Error getting response from Chef:", error);
            await speak("Sorry, I'm having a little trouble right now. Please try again in a moment.");
        }
        
        setCommandStatus('listening');
    }, [currentStep, recipe, speak]);


    // --- Voice Recognition ---
    useEffect(() => {
        if (!isSpeechSupported) {
            setStatusText("Voice control is not supported on this browser.");
            return;
        }

        const recognition = new SpeechRecognition();
        recognitionRef.current = recognition;
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onstart = () => {
            if (isMountedRef.current) {
                 setCommandStatus('listening');
            }
        };
        
        recognition.onresult = (event: any) => {
            const lastResult = event.results[event.results.length - 1];
            if (lastResult.isFinal) {
                const transcript = lastResult[0].transcript.trim().toLowerCase();
                
                if (transcript.includes("next step")) {
                    recognition.stop();
                    handleNext();
                } else if (transcript.includes("previous step") || transcript.includes("go back")) {
                    recognition.stop();
                    handlePrev();
                } else if (transcript.includes("hey chef")) {
                    recognition.stop();
                    handleChefQuestion(transcript);
                }
            }
        };
        
        recognition.onend = () => {
            if (isMountedRef.current) {
                // Automatically restart listening after a command
                setTimeout(() => {
                    try {
                        recognitionRef.current?.start();
                    } catch(e) {
                        console.warn("Could not restart recognition in cooking mode.", e);
                    }
                }, 500);
            }
        };

        recognition.onerror = (event: any) => {
            console.error("Speech recognition error:", event.error);
             if (isMountedRef.current) {
                setCommandStatus('error');
                setStatusText('Sorry, there was a voice recognition error.');
             }
        };
        
        try {
            recognition.start();
        } catch(e) {
            console.warn("Could not start recognition, might already be active.", e);
        }

        return () => {
            if (recognitionRef.current) {
                recognitionRef.current.onend = null; // prevent restart on unmount
                recognitionRef.current.stop();
            }
        };
    }, [handleNext, handlePrev, handleChefQuestion]);

    const StatusIndicator = () => {
        let icon;
        switch (commandStatus) {
            case 'listening':
                icon = (
                    <span className="relative flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                    </span>
                );
                break;
            case 'processing':
                icon = <div className="w-3 h-3 text-sky-400 animate-spin">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                </div>;
                break;
            case 'speaking':
                 icon = <div className="w-3 h-3 text-amber-400">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor"><path d="M10 2a6 6 0 00-6 6v3.586l-1.707 1.707A1 1 0 003 15v1a1 1 0 001 1h12a1 1 0 001-1v-1a1 1 0 00-.293-.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" /></svg>
                 </div>;
                 break;
            default:
                icon = <div className="w-3 h-3 text-red-400">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                </div>;
        }

        return <p className="flex items-center justify-center gap-2">{icon} {statusText}</p>;
    }


    return (
        <div className="fixed inset-0 bg-stone-900/95 backdrop-blur-sm z-50 flex flex-col items-center justify-center p-4 animate-fade-in text-white">
            <header className="absolute top-0 left-0 right-0 flex justify-between items-center p-4">
                <h2 className="text-xl font-bold font-serif">{recipe.recipeName}</h2>
                <button
                    onClick={onExit}
                    className="flex items-center gap-2 px-4 py-2 bg-red-600/80 rounded-lg hover:bg-red-500 transition-colors"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                    Exit
                </button>
            </header>

            <main className="flex-1 flex flex-col items-center justify-center text-center w-full max-w-3xl">
                <div className="mb-8">
                    <span className="text-amber-400 font-bold text-2xl">Step {currentStep + 1} of {recipe.instructions.length}</span>
                </div>
                <p className="font-serif text-4xl md:text-5xl leading-snug">
                    {recipe.instructions[currentStep]}
                </p>
            </main>

            <footer className="w-full">
                <div className="flex justify-center items-center gap-4 mb-4">
                    <button onClick={handlePrev} disabled={currentStep === 0} className="px-8 py-4 bg-white/10 rounded-lg hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">Previous</button>
                    <button onClick={handleNext} disabled={currentStep === recipe.instructions.length - 1} className="px-8 py-4 bg-white/10 rounded-lg hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">Next</button>
                </div>
                <div className="text-center text-stone-400 text-sm h-5">
                   <StatusIndicator />
                </div>
            </footer>
        </div>
    );
};

export default CookingMode;
