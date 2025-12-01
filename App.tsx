import React, { useState, useEffect, useRef } from 'react';
import Sidebar from './components/Sidebar';
import ChatMessage from './components/ChatMessage';
import { Message, Module, ChatSession } from './types';
import { INITIAL_MODULES } from './constants';
import { sendMessageToGemini } from './services/geminiService';
import { 
    loadSessions, 
    saveSessionsDebounced, 
    saveSessionsNow,
    createNewSession, 
    generateId, 
    clearAllHistory 
} from './storage';

const DEFAULT_TITLE = 'Nova Aula';

const App: React.FC = () => {
  // Global state for all sessions
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string>('');
  
  // Local state for the current view
  const [messages, setMessages] = useState<Message[]>([]);
  const [modules, setModules] = useState<Module[]>(INITIAL_MODULES);
  
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const initialized = useRef(false);

  // Load from local storage on mount
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const { sessions: loadedSessions, lastId } = loadSessions();

    if (loadedSessions.length > 0) {
        setSessions(loadedSessions);
        // If last session was paused, maybe we shouldn't auto-load it to allow "continuar" logic?
        // But for UX it's better to load the last state.
        const targetId = lastId || loadedSessions[0].id;
        loadSession(targetId, loadedSessions);
    } else {
        handleNewSession();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist changes
  useEffect(() => {
    if (sessions.length > 0 && currentSessionId) {
        saveSessionsDebounced(sessions, currentSessionId);
    }
  }, [sessions, currentSessionId]);

  // Sync current messages/modules back to the sessions array
  useEffect(() => {
    if (!currentSessionId) return;

    setSessions(prevSessions => {
      const index = prevSessions.findIndex(s => s.id === currentSessionId);
      if (index === -1) return prevSessions;

      const currentSession = prevSessions[index];
      
      // Calculate derived state (summary/paused) based on recent messages
      let newSummary = currentSession.summary;
      let newIsPaused = currentSession.isPaused;

      // Logic to extract summary if the last interaction was a "bye"
      if (messages.length > 0) {
          const lastMsg = messages[messages.length - 1];
          const secondLastMsg = messages.length > 1 ? messages[messages.length - 2] : null;

          if (lastMsg.role === 'model' && secondLastMsg && secondLastMsg.role === 'user') {
              const userText = secondLastMsg.text.toLowerCase();
              if (userText.includes('até amanhã') || userText.includes('ate amanha') || userText.includes('tchau')) {
                  newIsPaused = true;
                  newSummary = lastMsg.text.split('\n')[0].substring(0, 80) + '...';
              }
          }
      }
      
      // If user starts typing again in a paused session (and it's not "continuar"), unpause it
      if (currentSession.isPaused && messages.length > currentSession.messages.length) {
         const lastUserMsg = messages[messages.length - 1];
         if (lastUserMsg.role === 'user' && !['continuar', 'retomar'].includes(lastUserMsg.text.toLowerCase())) {
             newIsPaused = false;
         }
      }

      // Avoid unnecessary updates
      if (
          currentSession.messages === messages && 
          currentSession.modules === modules && 
          currentSession.summary === newSummary &&
          currentSession.isPaused === newIsPaused
      ) {
        return prevSessions;
      }

      const updatedSession = {
        ...currentSession,
        messages,
        modules,
        lastModified: Date.now(),
        summary: newSummary,
        isPaused: newIsPaused,
        title: (currentSession.title === DEFAULT_TITLE && messages.find(m => m.role === 'user'))
          ? generateTitle(messages.find(m => m.role === 'user')!.text)
          : currentSession.title
      };

      const newSessions = [...prevSessions];
      newSessions[index] = updatedSession;
      return newSessions;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, modules]); 

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const generateTitle = (text: string) => {
      const clean = text.replace(/\*\*/g, '').substring(0, 25);
      return clean.length < text.length ? clean + '...' : clean;
  };

  const handleNewSession = () => {
    const newSession = createNewSession();
    
    setSessions(prev => [newSession, ...prev]);
    setCurrentSessionId(newSession.id);
    
    // Reset local state
    setMessages([]);
    setModules(INITIAL_MODULES);
    
    // Immediate save to ensure new session exists in storage
    saveSessionsNow([newSession, ...sessions], newSession.id);
    
    setTimeout(() => handleInitialGreeting(), 100);
    if(window.innerWidth < 768) setIsSidebarOpen(false);
  };

  const loadSession = (id: string, sessionsList = sessions) => {
    const session = sessionsList.find(s => s.id === id);
    if (session) {
      setCurrentSessionId(session.id);
      setMessages(session.messages);
      setModules(session.modules);
      if(window.innerWidth < 768) setIsSidebarOpen(false);
    }
  };

  const handleDeleteSession = (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      if(!window.confirm("Apagar esta aula do histórico?")) return;

      const newSessions = sessions.filter(s => s.id !== id);
      setSessions(newSessions);
      saveSessionsNow(newSessions, id === currentSessionId ? '' : currentSessionId);

      if (id === currentSessionId) {
          if (newSessions.length > 0) {
              loadSession(newSessions[0].id, newSessions);
          } else {
              handleNewSession(); 
          }
      }
  };

  const handleInitialGreeting = async () => {
    setIsLoading(true);
    try {
      const apiKey = process.env.API_KEY || '';
      const response = await sendMessageToGemini([], "Olá professor! Estou pronto para começar.", apiKey);
      
      const welcomeMsg: Message = {
        id: generateId(),
        role: 'model',
        text: response,
        timestamp: Date.now()
      };
      setMessages([welcomeMsg]);
    } catch (error) {
      console.error(error);
      setMessages([{
        id: generateId(),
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
    
    const inputNormalized = input.trim().toLowerCase();
    
    // Variables to track which session/history we are actually adding to
    let activeSessionId = currentSessionId;
    let activeMessages = messages;

    // --- RESUME LOGIC ---
    // If user says "continuar" or "retomar"
    if (['continuar', 'retomar'].includes(inputNormalized)) {
       // Check if current session is effectively new/empty (only welcome message)
       const isCurrentSessionNew = messages.length <= 1;

       if (isCurrentSessionNew) {
           // Find the most recent paused session
           const lastPausedSession = sessions
               .filter(s => s.isPaused)
               .sort((a, b) => b.lastModified - a.lastModified)[0];

           if (lastPausedSession) {
               // Switch context to that session
               activeSessionId = lastPausedSession.id;
               activeMessages = lastPausedSession.messages;
               
               setCurrentSessionId(activeSessionId);
               // We don't call setMessages here yet, we will update it with the new message included below
           }
       }
    }

    const userMsg: Message = {
      id: generateId(),
      role: 'user',
      text: input.trim(),
      timestamp: Date.now()
    };

    // Construct new history based on the active session (either the current one or the resumed one)
    const nextMessages = [...activeMessages, userMsg];
    
    // Update State
    setMessages(nextMessages);
    setInput('');
    setIsLoading(true);

    if (inputRef.current) {
        inputRef.current.style.height = 'auto';
    }

    try {
      const apiKey = process.env.API_KEY || '';
      // Send the active history to the API
      const responseText = await sendMessageToGemini(nextMessages, userMsg.text, apiKey);

      const aiMsg: Message = {
        id: generateId(),
        role: 'model',
        text: responseText,
        timestamp: Date.now()
      };

      setMessages(prev => [...prev, aiMsg]);
    } catch (error) {
      console.error(error);
      const errorMsg: Message = {
        id: generateId(),
        role: 'model',
        text: "Desculpe, tive um pequeno problema técnico. Podemos tentar novamente?",
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearAll = () => {
    if (confirm('Tem certeza que deseja apagar TODO o histórico?')) {
        clearAllHistory();
        window.location.reload();
    }
  };

  const handleFinishSession = () => {
    setInput("Até amanhã");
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
        onClearAll={handleClearAll}
        sessions={sessions}
        currentSessionId={currentSessionId}
        onNewSession={handleNewSession}
        onSelectSession={(id) => loadSession(id)}
        onDeleteSession={handleDeleteSession}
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
              <h1 className="text-lg font-bold text-gray-800">
                {sessions.find(s => s.id === currentSessionId)?.title || 'Professor de Dados'}
              </h1>
              <div className="flex items-center text-xs">
                {sessions.find(s => s.id === currentSessionId)?.isPaused ? (
                    <span className="text-orange-500 font-medium flex items-center">
                         <span className="w-2 h-2 bg-orange-400 rounded-full mr-1"></span>
                         Aula Pausada
                    </span>
                ) : (
                    <span className="text-green-600 font-medium flex items-center">
                        <span className="w-2 h-2 bg-green-500 rounded-full mr-1 animate-pulse"></span>
                        Gravando...
                    </span>
                )}
              </div>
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
                <p>Iniciando nova aula...</p>
             </div>
          )}
          
          {messages.map((msg, idx) => (
            <ChatMessage key={msg.id || `${msg.timestamp}-${idx}`} message={msg} />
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
