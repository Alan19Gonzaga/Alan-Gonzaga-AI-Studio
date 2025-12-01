import React from 'react';
import { Module, ChatSession } from '../types';

interface SidebarProps {
  modules: Module[];
  isOpen: boolean;
  toggleSidebar: () => void;
  onClearAll: () => void;
  sessions: ChatSession[];
  currentSessionId: string;
  onNewSession: () => void;
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string, e: React.MouseEvent) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  modules, 
  isOpen, 
  toggleSidebar, 
  onClearAll,
  sessions,
  currentSessionId,
  onNewSession,
  onSelectSession,
  onDeleteSession
}) => {
  // Format date for history items
  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-20 md:hidden"
          onClick={toggleSidebar}
        />
      )}

      {/* Sidebar Content */}
      <div className={`
        fixed inset-y-0 left-0 z-30 w-72 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        md:relative md:translate-x-0 flex flex-col
      `}>
        <div className="p-5 border-b border-gray-100 bg-blue-50">
          <h1 className="text-xl font-bold text-blue-800">Sala de Aula</h1>
          <p className="text-xs text-blue-600 mt-1">Análise de Dados do Google</p>
        </div>

        <div className="p-4 pb-0">
            <button 
                onClick={onNewSession}
                className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm transition-colors text-sm font-medium"
            >
                <span className="text-lg">+</span>
                <span>Nova Mentoria</span>
            </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
          
          {/* History Section */}
          <div>
             <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center">
                <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                Histórico de Aulas
             </h2>
             <div className="space-y-1">
                {sessions.length === 0 && (
                    <p className="text-xs text-gray-400 italic pl-2">Nenhuma aula gravada.</p>
                )}
                {sessions.sort((a,b) => b.lastModified - a.lastModified).map(session => (
                    <div 
                        key={session.id}
                        onClick={() => onSelectSession(session.id)}
                        className={`
                            group flex items-center justify-between p-2 rounded-md cursor-pointer text-sm transition-all
                            ${session.id === currentSessionId 
                                ? 'bg-blue-50 text-blue-700 border border-blue-100 shadow-sm' 
                                : 'text-gray-600 hover:bg-gray-50 border border-transparent'}
                        `}
                    >
                        <div className="flex-1 min-w-0 pr-2">
                            <div className="flex items-center justify-between">
                                <p className="truncate font-medium">{session.title}</p>
                                {session.isPaused && <span className="text-[10px] text-orange-400 ml-1">⏸️</span>}
                            </div>
                            
                            {/* Summary Display */}
                            {session.summary ? (
                                <p className="text-[10px] text-gray-500 mt-0.5 line-clamp-1 italic">
                                    "{session.summary.replace(/\*\*/g, '').substring(0, 40)}..."
                                </p>
                            ) : (
                                <p className="text-[10px] opacity-70 mt-0.5">{formatDate(session.lastModified)}</p>
                            )}
                        </div>
                        <button 
                            onClick={(e) => onDeleteSession(session.id, e)}
                            className={`
                                p-1 rounded-full text-gray-400 hover:text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-opacity
                                ${session.id === currentSessionId ? 'opacity-100' : ''}
                            `}
                            title="Apagar aula"
                        >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                    </div>
                ))}
             </div>
          </div>

          <div className="border-t border-gray-100 pt-4"></div>

          {/* Current Progress Section */}
          <div>
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Roteiro Atual</h2>
            <div className="space-y-3">
                {modules.map((module) => (
                    <div 
                    key={module.id}
                    className={`
                        flex items-start p-2 rounded-lg border transition-colors
                        ${module.status === 'active' ? 'bg-blue-50 border-blue-200' : ''}
                        ${module.status === 'completed' ? 'bg-green-50 border-green-200 opacity-70' : ''}
                        ${module.status === 'pending' ? 'bg-gray-50 border-gray-100 text-gray-400' : ''}
                    `}
                    >
                    <span className="text-xl mr-2">{module.icon}</span>
                    <div>
                        <h3 className={`text-xs font-medium ${module.status === 'active' ? 'text-blue-900' : 'text-gray-700'}`}>
                        {module.title}
                        </h3>
                    </div>
                    </div>
                ))}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-gray-100 bg-gray-50">
          <button
            onClick={() => onClearAll()}
            className="w-full py-2 px-4 text-xs font-medium text-red-600 bg-white border border-red-200 rounded hover:bg-red-50 transition-colors"
          >
            Apagar Tudo
          </button>
        </div>
      </div>
    </>
  );
};

export default Sidebar;
