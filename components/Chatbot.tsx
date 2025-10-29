import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { Recipe } from '../types';
import { getChatResponse } from '../services/geminiService';

interface ChatbotProps {
    recipe: Recipe | null;
}

type Message = {
    role: 'user' | 'model';
    text: string;
}

// Check for browser support
const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
const isSpeechSupported = !!SpeechRecognition && 'speechSynthesis' in window;

const Chatbot: React.FC<ChatbotProps> = ({ recipe }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([
        { role: 'model', text: "Hi there! I'm Chef. Enable my voice to talk hands-free!" }
    ]);
    const [inputValue, setInputValue] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isVoiceEnabled, setIsVoiceEnabled] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const recognitionRef = useRef<any>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(scrollToBottom, [messages, isLoading]);

    // Reset chat if the recipe context changes
    useEffect(() => {
        setMessages([
             { role: 'model', text: recipe ? `I see you're looking at "${recipe.recipeName}". What would you like to know?` : "Hi there! I'm Chef. Ask me anything about recipes, or we can just chat!" }
        ]);
    }, [recipe]);
    
    const speak = useCallback((text: string) => {
        setIsSpeaking(true);
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.onend = () => {
            setIsSpeaking(false);
        };
        window.speechSynthesis.cancel(); // Stop any ongoing speech
        window.speechSynthesis.speak(utterance);
    }, []);

    const handleSendMessage = useCallback(async (e: React.FormEvent | null, voiceInput?: string) => {
        e?.preventDefault();
        const trimmedInput = voiceInput || inputValue.trim();
        if (!trimmedInput) return;

        const newMessages: Message[] = [...messages, { role: 'user', text: trimmedInput }];
        setMessages(newMessages);
        setInputValue('');
        setIsLoading(true);

        try {
            const responseText = await getChatResponse(newMessages, recipe);
            setMessages(prev => [...prev, { role: 'model', text: responseText }]);
            if (isVoiceEnabled) {
                speak(responseText);
            }
        } catch (error) {
            console.error("Chatbot error:", error);
            const errorMsg = "Oops! Something went wrong. Please try again.";
            setMessages(prev => [...prev, { role: 'model', text: errorMsg }]);
             if (isVoiceEnabled) {
                speak(errorMsg);
            }
        } finally {
            setIsLoading(false);
        }
    }, [inputValue, messages, recipe, isVoiceEnabled, speak]);
    
    // Refs to hold current state for handlers, preventing stale closures.
    const isBusyRef = useRef(false);
    const isOpenRef = useRef(isOpen);
    useEffect(() => {
        isBusyRef.current = isLoading || isSpeaking;
        isOpenRef.current = isOpen;
    }, [isLoading, isSpeaking, isOpen]);


    // Main effect for managing the speech recognition lifecycle.
    // This effect only runs when voice control is enabled or disabled.
    useEffect(() => {
        if (!isSpeechSupported || !isVoiceEnabled) {
            if (recognitionRef.current) {
                recognitionRef.current.stop();
            }
            return;
        }

        if (!recognitionRef.current) {
            recognitionRef.current = new SpeechRecognition();
            recognitionRef.current.continuous = true;
            recognitionRef.current.interimResults = true;
            recognitionRef.current.lang = 'en-US';
        }
        
        const recognition = recognitionRef.current;

        recognition.onstart = () => setIsListening(true);
        
        recognition.onend = () => {
             setIsListening(false);
             // Auto-restart listening if voice is enabled and we are not busy.
             if (isVoiceEnabled && !isBusyRef.current) {
                setTimeout(() => {
                    try { recognition.start(); } catch (e) {
                        console.warn("Could not restart recognition", e);
                    }
                }, 500);
             }
        };

        recognition.onerror = (event: any) => {
            console.error("Speech recognition error:", event.error);
            setIsListening(false);
        };

        recognition.onresult = (event: any) => {
            const lastResult = event.results[event.results.length - 1];
            if (lastResult.isFinal) {
                const transcript = lastResult[0].transcript.trim().toLowerCase();

                if (transcript.includes("hey chef")) {
                    recognition.stop();
                    if (!isOpenRef.current) {
                        setIsOpen(true);
                    }
                    const command = transcript.split("hey chef")[1]?.trim();
                    if (command) {
                        handleSendMessage(null, command);
                    }
                } else if (isOpenRef.current) {
                    recognition.stop();
                    handleSendMessage(null, transcript);
                }
            }
        };
        
        try {
            recognition.start();
        } catch(e) {
            console.warn("Could not start recognition, might already be active.", e);
        }

        return () => {
            if (recognitionRef.current) {
                recognitionRef.current.onend = null;
                recognitionRef.current.stop();
            }
        };
    }, [isVoiceEnabled, handleSendMessage]);


    const toggleVoiceControl = () => {
        setIsVoiceEnabled(prev => !prev);
        if (isSpeaking) {
            window.speechSynthesis.cancel();
            setIsSpeaking(false);
        }
    }

    const VoiceStatus: React.FC = () => {
        if (!isVoiceEnabled) return <p className="text-xs text-center text-stone-400">Enable voice to talk to Chef.</p>;
        
        let statusText = 'Listening for "Hey Chef"...';
        if (isListening && isOpen) statusText = 'Listening...';
        if (isSpeaking) statusText = 'Chef is speaking...';
        if (isLoading) statusText = 'Chef is thinking...';
        
        return (
            <div className="flex items-center justify-center gap-2 text-xs text-stone-500">
                <span className="relative flex h-2 w-2">
                    {isListening && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>}
                    <span className={`relative inline-flex rounded-full h-2 w-2 ${isListening ? 'bg-green-500' : 'bg-stone-300'}`}></span>
                </span>
                {statusText}
            </div>
        );
    };


    return (
        <>
            <div className={`fixed bottom-0 right-0 m-6 transition-transform duration-300 ease-in-out ${isOpen ? 'transform translate-y-24 opacity-0' : 'transform translate-y-0 opacity-100'}`}>
                <button
                    onClick={() => setIsOpen(true)}
                    className="bg-amber-500 text-white rounded-full p-4 shadow-lg hover:bg-amber-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500"
                    aria-label="Open chat"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M2 5a2 2 0 012-2h7a2 2 0 012 2v4a2 2 0 01-2 2H9l-3 3v-3H4a2 2 0 01-2-2V5z" />
                        <path d="M15 7v2a2 2 0 012 2v5a2 2 0 01-2 2h-1l-3 3v-3h-3a2 2 0 01-2-2V9a2 2 0 012-2h4z" />
                    </svg>
                </button>
            </div>

            <div className={`fixed bottom-0 right-0 m-6 w-full max-w-sm h-full max-h-[70vh] bg-white rounded-2xl shadow-2xl flex flex-col transition-all duration-300 ease-in-out origin-bottom-right ${isOpen ? 'transform scale-100 opacity-100' : 'transform scale-95 opacity-0 pointer-events-none'}`}>
                <header className="flex items-center justify-between p-4 border-b border-stone-200 bg-amber-50 rounded-t-2xl">
                    <h2 className="font-serif text-xl font-bold text-stone-800">Chat with Chef</h2>
                    <div className="flex items-center gap-4">
                        {isSpeechSupported && (
                             <button 
                                onClick={toggleVoiceControl}
                                className={`p-2 rounded-full transition-colors ${isVoiceEnabled ? 'bg-red-500 text-white' : 'bg-stone-200 text-stone-600 hover:bg-stone-300'}`}
                                aria-label={isVoiceEnabled ? 'Disable voice control' : 'Enable voice control'}
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                  <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd" />
                                </svg>
                            </button>
                        )}
                        <button
                            onClick={() => setIsOpen(false)}
                            className="text-stone-500 hover:text-stone-800"
                            aria-label="Close chat"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </header>
                
                <div className="flex-1 p-4 overflow-y-auto bg-stone-50">
                    <div className="space-y-4">
                        {messages.map((message, index) => (
                            <div key={index} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[80%] rounded-2xl px-4 py-2 ${message.role === 'user' ? 'bg-amber-500 text-white rounded-br-none' : 'bg-stone-200 text-stone-800 rounded-bl-none'}`}>
                                    <p className="text-sm">{message.text}</p>
                                </div>
                            </div>
                        ))}
                        {isLoading && (
                            <div className="flex justify-start">
                                <div className="max-w-[80%] rounded-2xl px-4 py-2 bg-stone-200 text-stone-800 rounded-bl-none">
                                    <div className="flex items-center justify-center space-x-1">
                                        <div className="w-2 h-2 bg-stone-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                                        <div className="w-2 h-2 bg-stone-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                                        <div className="w-2 h-2 bg-stone-400 rounded-full animate-bounce"></div>
                                    </div>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>
                </div>

                <div className="p-4 border-t border-stone-200 bg-white rounded-b-2xl">
                    <form onSubmit={handleSendMessage}>
                        <div className="relative">
                            <input
                                type="text"
                                value={inputValue}
                                onChange={(e) => setInputValue(e.target.value)}
                                placeholder={isListening ? 'Listening...' : 'Ask a question...'}
                                disabled={isLoading || isVoiceEnabled}
                                className="w-full px-4 py-2 bg-stone-100 rounded-full focus:ring-2 focus:ring-amber-500 focus:outline-none transition duration-200 pr-12 disabled:bg-stone-200"
                                aria-label="Chat input"
                            />
                            <button
                                type="submit"
                                disabled={isLoading || !inputValue.trim()}
                                className="absolute inset-y-0 right-0 flex items-center justify-center h-full w-12 text-amber-500 hover:text-amber-600 disabled:text-stone-400 disabled:cursor-not-allowed transition-colors"
                                aria-label="Send message"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
                                    <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                                </svg>
                            </button>
                        </div>
                    </form>
                     {isSpeechSupported && <div className="mt-2"><VoiceStatus /></div>}
                </div>
            </div>
        </>
    );
};

export default Chatbot;