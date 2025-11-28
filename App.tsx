import React, { useState, useEffect, useRef } from 'react';
import Sidebar from './components/Sidebar';
import ChatMessage from './components/ChatMessage';
import { Message, Module } from './types';
import { INITIAL_MODULES } from './constants';
import { sendMessageToGemini } from './services/geminiService';

// Key for LocalStorage
const STORAGE_KEY = 'google_analytics_mentor_data_v1';

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [modules, setModules] = useState<Module[]>(INITIAL_MODULES);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Load from local storage on mount
  useEffect(() => {
    const savedData = localStorage.getItem(STORAGE_KEY);
    if (savedData) {
      try {
        const parsed = JSON.parse(savedData);
        setMessages(parsed.messages || []);
        if (parsed.modules) setModules(parsed.modules);
      } catch (e) {
        console.error("Failed to load saved state", e);
      }
    } else {
      // Initial greeting if no history
      handleInitialGreeting();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Save to local storage whenever state changes
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        messages,
        modules
      }));
    }
  }, [messages, modules]);

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleInitialGreeting = async () => {
    // We send an empty prompt to the AI with the system instruction to trigger the welcome
    setIsLoading(true);
    try {
      const apiKey = process.env.API_KEY || '';
      const response = await sendMessageToGemini([], "Olá professor! Estou pronto para começar.", apiKey);
      
      const welcomeMsg: Message = {
        role: 'model',
        text: response,
        timestamp: Date.now()
      };
      setMessages([welcomeMsg]);
    } catch (error) {
      console.error(error);
      setMessages([{
        role: 'model',
        text: "Olá! Parece que estou sem meu caderno de anotações (Erro de API). Verifique sua chave de API.",
        timestamp: Date.now()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg: Message = {
      role: 'user',
      text: input.trim(),
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    // Reset textarea height
    if (inputRef.current) {
        inputRef.current.style.height = 'auto';
    }

    try {
      const apiKey = process.env.API_KEY || '';
      const responseText = await sendMessageToGemini(messages, userMsg.text, apiKey);

      const aiMsg: Message = {
        role: 'model',
        text: responseText,
        timestamp: Date.now()
      };

      setMessages(prev => [...prev, aiMsg]);
    } catch (error) {
      console.error(error);
      const errorMsg: Message = {
        role: 'model',
        text: "Desculpe, tive um pequeno problema técnico. Podemos tentar novamente?",
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearHistory = () => {
    localStorage.removeItem(STORAGE_KEY);
    setMessages([]);
    setModules(INITIAL_MODULES);
    window.location.reload();
  };

  const handleFinishSession = () => {
    setInput("Até amanhã");
    // We could auto-submit here, but let's let the user confirm or edit
    if (inputRef.current) inputRef.current.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleInputResize = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setInput(e.target.value);
      e.target.style.height = 'auto';
      e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
  };

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      <Sidebar 
        modules={modules} 
        isOpen={isSidebarOpen} 
        toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)} 
        onClearHistory={handleClearHistory}
      />

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-full relative">
        
        {/* Header */}
        <header className="bg-white border-b border-gray-200 h-16 flex items-center px-4 justify-between shadow-sm z-10">
          <div className="flex items-center">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="md:hidden mr-3 p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div className="flex flex-col">
              <h1 className="text-lg font-bold text-gray-800">Professor de Dados</h1>
              <span className="text-xs text-green-600 font-medium flex items-center">
                <span className="w-2 h-2 bg-green-500 rounded-full mr-1 animate-pulse"></span>
                Online
              </span>
            </div>
          </div>
          
          <button 
            onClick={handleFinishSession}
            className="text-xs font-semibold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-full hover:bg-blue-100 transition-colors border border-blue-200"
          >
            🌙 Até amanhã
          </button>
        </header>

        {/* Chat Stream */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-2 bg-slate-50">
          {messages.length === 0 && !isLoading && (
             <div className="flex flex-col items-center justify-center h-full text-center text-gray-400 opacity-60">
                <span className="text-4xl mb-2">🎓</span>
                <p>Iniciando aula...</p>
             </div>
          )}
          
          {messages.map((msg, idx) => (
            <ChatMessage key={`${msg.timestamp}-${idx}`} message={msg} />
          ))}
          
          {isLoading && (
            <div className="flex items-center space-x-2 p-4 bg-white rounded-2xl rounded-tl-none w-24 border border-gray-100 shadow-sm">
              <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
              <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
              <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-white border-t border-gray-200">
          <div className="max-w-4xl mx-auto relative flex items-end bg-gray-50 border border-gray-300 rounded-2xl shadow-sm focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent transition-all">
            <textarea
              ref={inputRef}
              value={input}
              onChange={handleInputResize}
              onKeyDown={handleKeyDown}
              placeholder="Digite sua dúvida ou resposta..."
              className="w-full bg-transparent border-none focus:ring-0 p-4 min-h-[56px] max-h-[120px] resize-none text-gray-700 placeholder-gray-400"
              rows={1}
            />
            <button
              onClick={handleSendMessage}
              disabled={!input.trim() || isLoading}
              className={`
                mb-2 mr-2 p-2 rounded-xl transition-all duration-200
                ${!input.trim() || isLoading 
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed' 
                  : 'bg-blue-600 text-white hover:bg-blue-700 shadow-md transform hover:scale-105'}
              `}
            >
              <svg className="w-5 h-5 transform rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          </div>
          <p className="text-center text-[10px] text-gray-400 mt-2">
            O Professor pode cometer erros. Verifique informações importantes.
          </p>
        </div>
      </div>
    </div>
  );
};

export default App;
