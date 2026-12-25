import React from 'react';
import { Send, Bot, Copy, Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { AIResult, ChatTurn } from '../../shared/api';
import { memoryService } from '../services/MemoryService';

interface AIAssistantProps {
    userName: string;
    hasApiKey: boolean;
}

interface DisplayMessage {
    role: 'user' | 'assistant' | 'error';
    content: string;
}

// An error is for the user to see. The model does not get it, nor the question that failed.
const toTurns = (messages: DisplayMessage[]) =>
    messages.filter((message, index): message is ChatTurn =>
        message.role !== 'error' && messages[index + 1]?.role !== 'error');

export const AIAssistant: React.FC<AIAssistantProps> = ({ userName, hasApiKey }) => {
    const [input, setInput] = React.useState('');
    const [messages, setMessages] = React.useState<DisplayMessage[]>([]);
    const [isTyping, setIsTyping] = React.useState(false);
    const endRef = React.useRef<HTMLDivElement>(null);

    React.useEffect(() => {
        endRef.current?.scrollIntoView({ block: 'end' });
    }, [messages, isTyping]);

    const ask = async (request: () => Promise<AIResult>, title = '') => {
        setIsTyping(true);
        try {
            const result = await request();
            setMessages(prev => [...prev, result.ok
                ? { role: 'assistant', content: title + result.text }
                : { role: 'error', content: result.error }]);
        } catch (error) {
            console.error('AI request failed:', error);
            setMessages(prev => [...prev, { role: 'error', content: 'The AI request failed. Try again.' }]);
        } finally {
            setIsTyping(false);
        }
    };

    const handleSend = () => {
        const content = input.trim();
        if (!content || isTyping) return;
        const next: DisplayMessage[] = [...messages, { role: 'user', content }];
        setMessages(next);
        setInput('');
        void ask(() => window.omnichat.chat(toTurns(next)));
    };

    const handleCatchUp = () =>
        void ask(() => window.omnichat.summarize(memoryService.getMessages()), '**Catch Up Summary:**\n\n');

    const greeting: DisplayMessage = {
        role: 'assistant',
        content: `Hello${userName ? ' ' + userName : ''}! I'm your AI assistant powered by Gemini. How can I help you today?`,
    };

    return (
        <div className="flex flex-col h-full w-full bg-gray-900 text-white">
            <div className="flex items-center p-4 border-b border-white/10 bg-gray-900/50 backdrop-blur-md justify-between">
                <div className="flex items-center">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center shadow-lg shadow-pink-500/20 mr-3">
                        <Bot className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h2 className="font-semibold text-lg">AI Assistant</h2>
                        <p className="text-xs text-gray-400">Powered by Gemini</p>
                    </div>
                </div>
                <button
                    onClick={handleCatchUp}
                    disabled={isTyping || !hasApiKey}
                    className="flex items-center gap-2 px-3 py-1.5 bg-gray-800 hover:bg-gray-700 rounded-lg text-xs font-medium transition-colors border border-white/10 disabled:opacity-50"
                    title="Sends your recent messages to Gemini for a summary"
                >
                    <RefreshCw size={14} />
                    Catch Up
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {[greeting, ...messages].map((msg, idx) => (
                    <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[85%] rounded-2xl p-4 ${msg.role === 'user'
                            ? 'bg-blue-600 text-white rounded-tr-none'
                            : msg.role === 'error'
                                ? 'bg-red-900/50 border border-red-500/50 text-red-200 rounded-tl-none'
                                : 'bg-gray-800 text-gray-100 rounded-tl-none border border-white/5'
                            }`}>
                            {msg.role === 'error' && <AlertCircle size={16} className="inline-block mr-2 mb-1" />}
                            <div className="prose prose-invert prose-sm max-w-none leading-relaxed">
                                {msg.role === 'assistant' ? (
                                    <ReactMarkdown
                                        remarkPlugins={[remarkGfm]}
                                        components={{
                                            a: ({ href, children }) => (
                                                <a
                                                    href={href}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-blue-400 hover:underline cursor-pointer"
                                                >
                                                    {children}
                                                </a>
                                            ),
                                            // An image address can carry private text to another server.
                                            img: ({ alt }) => <span>{alt}</span>,
                                        }}
                                    >
                                        {msg.content}
                                    </ReactMarkdown>
                                ) : (
                                    <p className="whitespace-pre-wrap">{msg.content}</p>
                                )}
                            </div>
                            {msg.role === 'assistant' && (
                                <div className="mt-3 flex gap-2">
                                    <button
                                        onClick={() => navigator.clipboard.writeText(msg.content)}
                                        className="text-xs flex items-center gap-1 px-2 py-1 rounded bg-white/10 hover:bg-white/20 transition-colors"
                                    >
                                        <Copy size={12} /> Copy
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                ))}
                {isTyping && (
                    <div className="flex justify-start">
                        <div className="bg-gray-800 rounded-2xl rounded-tl-none p-4 border border-white/5">
                            <Loader2 className="w-5 h-5 text-gray-400 animate-spin" />
                        </div>
                    </div>
                )}
                <div ref={endRef} />
            </div>

            <div className="p-4 border-t border-white/10 bg-gray-900/50 backdrop-blur-md">
                <div className="relative">
                    <textarea
                        aria-label="Message to the AI assistant"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                                e.preventDefault();
                                handleSend();
                            }
                        }}
                        placeholder={hasApiKey ? "Ask Gemini anything..." : "Please set API Key in Settings"}
                        className="w-full bg-gray-800/50 border border-white/10 rounded-xl p-4 pr-12 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-pink-500/50 resize-none h-24"
                    />
                    <button
                        onClick={handleSend}
                        disabled={!input.trim() || isTyping}
                        aria-label="Send"
                        className="absolute right-3 bottom-3 p-2 bg-pink-600 rounded-lg text-white hover:bg-pink-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                        <Send size={18} />
                    </button>
                </div>
            </div>
        </div>
    );
};
