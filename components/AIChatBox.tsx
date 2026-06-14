
import React, { useState, useEffect, useRef } from 'react';
import { MessageCircle, X, Send, Sparkles, Bot, User, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Role } from '../types';
import { GoogleGenAI } from "@google/genai";

interface Message {
    id: string;
    sender: 'user' | 'ai';
    text: string;
    timestamp: Date;
}

export const AIChatBox: React.FC = () => {
    const { currentUser, currentRole, getStudentAttendanceStats } = useApp();
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([
        {
            id: '1',
            sender: 'ai',
            text: `Hi! I'm your AI academic assistant. I can help analyze your performance${currentRole === Role.STUDENT ? ' and attendance' : ''}. How can I help you today?`,
            timestamp: new Date()
        }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isOpen]);

    if (!currentUser) return null;

    const generateResponse = async (userMessage: string) => {
        setIsLoading(true);
        try {
            const apiKey = process.env.API_KEY || '';
            const isMockMode = apiKey === 'PLACEHOLDER_API_KEY' || !apiKey;

            // Context Engineering
            let systemContext = `You are a helpful, encouraging AI academic assistant for Aditya College of Engineering. \n`;
            let mockResponse = "";

            if (currentRole === Role.STUDENT) {
                const stats = getStudentAttendanceStats(currentUser.id);
                const currentPercentage = stats.percentage;
                const totalClasses = stats.totalClasses;
                const presentClasses = stats.presentClasses;

                // Calculate classes needed for 75%
                // (P + x) / (T + x) = 0.75 => P + x = 0.75T + 0.75x => 0.25x = 0.75T - P => x = 3T - 4P
                const needed = Math.ceil((3 * totalClasses) - (4 * presentClasses));
                const isSafe = currentPercentage >= 75;

                const analysis = isSafe
                    ? `You are safe with ${currentPercentage}%. Great job! Keep attending to maintain this score.`
                    : `You are currently at ${currentPercentage}%, which is below the 75% requirement. You strictly need to attend the next ${needed > 0 ? needed : 'few'} classes consecutively to catch up.`;

                systemContext += `User Context: You are talking to a student named ${currentUser.name}. 
                Attendance Stats: ${currentPercentage}% (${presentClasses}/${totalClasses} classes attended).
                Goal: 75% Attendance.
                Analysis: ${analysis}
                `;

                // Quick Mock Logic for Preview
                if (userMessage.toLowerCase().includes('attendance') || userMessage.toLowerCase().includes('75')) {
                    mockResponse = analysis;
                } else if (userMessage.toLowerCase().includes('study') || userMessage.toLowerCase().includes('plan')) {
                    mockResponse = "Based on your recent tests, I suggest focusing on Database Normalization and Operating Systems. I've curated some flashcards for you in the Prep Center.";
                } else {
                    mockResponse = `I see you're interested in that. As your academic assistant, I can help you track your progress. Your current attendance is ${currentPercentage}%.`;
                }
            } else {
                systemContext += `User Context: You are talking to a teacher named ${currentUser.name}. Assist them with academic planning.`;
                mockResponse = "I can help you schedule exams, analyze student performance, or generate lesson plans. What would you like to do?";
            }

            if (isMockMode) {
                await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate network delay
                setMessages(prev => [...prev, {
                    id: Date.now().toString(),
                    sender: 'ai',
                    text: mockResponse + " (Simulated Response: Add valid API Key to .env for full AI)",
                    timestamp: new Date()
                }]);
                return;
            }

            const client = new GoogleGenAI({ apiKey });

            // Construct the conversation prompt
            const prompt = `${systemContext}\n\nUser: ${userMessage}\nAI:`;

            const response = await client.models.generateContent({
                model: 'gemini-1.5-flash',
                contents: prompt,
            });

            const reply = response.text || "I'm having trouble analyzing that right now.";

            setMessages(prev => [...prev, {
                id: Date.now().toString(),
                sender: 'ai',
                text: reply,
                timestamp: new Date()
            }]);

        } catch (error) {
            console.warn("AI Fallback triggered:", error);
            // Fallback if the key is invalid but not caught by the check above
            const stats = currentRole === Role.STUDENT ? getStudentAttendanceStats(currentUser.id) : null;
            const fallbackMsg = stats
                ? `(Offline Mode) Your attendance is ${stats.percentage}%. ${stats.percentage < 75 ? 'You need to attend more classes.' : 'You are doing well!'}`
                : "I'm currently offline, but I'm here to help!";

            setMessages(prev => [...prev, {
                id: Date.now().toString(),
                sender: 'ai',
                text: fallbackMsg,
                timestamp: new Date()
            }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSend = () => {
        if (!input.trim()) return;
        const newUserMsg: Message = {
            id: Date.now().toString(),
            sender: 'user',
            text: input,
            timestamp: new Date()
        };
        setMessages(prev => [...prev, newUserMsg]);
        setInput('');
        generateResponse(input);
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') handleSend();
    };

    return (
        <div className="fixed bottom-6 right-6 z-[9999] flex flex-col items-end">
            {/* Chat Window */}
            {isOpen && (
                <div className="mb-4 w-[350px] md:w-[400px] h-[500px] bg-white rounded-[2rem] shadow-2xl border border-slate-100 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-10 duration-300">
                    {/* Header */}
                    <div className="bg-slate-900 p-6 flex justify-between items-center text-white">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-indigo-500 rounded-xl">
                                <Sparkles size={18} className="text-white" />
                            </div>
                            <div>
                                <h3 className="font-black text-sm tracking-wide">Gemini Assistant</h3>
                                <div className="flex items-center gap-1.5 opacity-70">
                                    <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></span>
                                    <span className="text-[10px] uppercase font-bold tracking-widest">Online</span>
                                </div>
                            </div>
                        </div>
                        <button
                            onClick={() => setIsOpen(false)}
                            className="p-2 hover:bg-white/10 rounded-full transition-colors"
                        >
                            <X size={18} />
                        </button>
                    </div>

                    {/* Messages Area */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
                        {messages.map((msg) => (
                            <div
                                key={msg.id}
                                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                                <div className={`max-w-[80%] p-4 rounded-2xl text-sm font-medium leading-relaxed shadow-sm ${msg.sender === 'user'
                                    ? 'bg-indigo-600 text-white rounded-tr-sm'
                                    : 'bg-white text-slate-700 border border-slate-100 rounded-tl-sm'
                                    }`}>
                                    {msg.text}
                                </div>
                            </div>
                        ))}
                        {isLoading && (
                            <div className="flex justify-start">
                                <div className="bg-white p-4 rounded-2xl rounded-tl-sm border border-slate-100 shadow-sm flex items-center gap-2">
                                    <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce"></span>
                                    <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                                    <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input Area */}
                    <div className="p-4 bg-white border-t border-slate-100">
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={handleKeyPress}
                                placeholder="Ask about attendance, tests..."
                                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 transition-all placeholder:font-medium"
                            />
                            <button
                                onClick={handleSend}
                                disabled={!input.trim() || isLoading}
                                className="bg-slate-900 text-white p-3 rounded-xl hover:bg-indigo-600 disabled:opacity-50 disabled:hover:bg-slate-900 transition-colors shadow-lg"
                            >
                                <Send size={18} />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Toggle Button */}
            <button
                onClick={() => setIsOpen(prev => !prev)}
                className={`group flex items-center justify-center p-4 rounded-full shadow-2xl transition-all duration-300 hover:scale-110 ${isOpen ? 'bg-slate-200 rotate-90 scale-90' : 'bg-slate-900 hover:bg-indigo-600'
                    }`}
            >
                {isOpen ? (
                    <X size={28} className="text-slate-600" />
                ) : (
                    <div className="relative">
                        <MessageCircle size={28} className="text-white" />
                        <span className="absolute -top-1 -right-1 flex h-3 w-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                        </span>
                    </div>
                )}
            </button>
        </div>
    );
};
