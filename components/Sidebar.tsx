import React from 'react';
import { Module } from '../types';

interface SidebarProps {
  modules: Module[];
  isOpen: boolean;
  toggleSidebar: () => void;
  onClearHistory: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ modules, isOpen, toggleSidebar, onClearHistory }) => {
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
        fixed inset-y-0 left-0 z-30 w-64 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        md:relative md:translate-x-0 flex flex-col
      `}>
        <div className="p-6 border-b border-gray-100 bg-blue-50">
          <h1 className="text-xl font-bold text-blue-800">Sala de Aula</h1>
          <p className="text-xs text-blue-600 mt-1">Análise de Dados do Google</p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Seu Roteiro</h2>
          {modules.map((module) => (
            <div 
              key={module.id}
              className={`
                flex items-start p-3 rounded-lg border transition-colors
                ${module.status === 'active' ? 'bg-blue-50 border-blue-200 shadow-sm' : ''}
                ${module.status === 'completed' ? 'bg-green-50 border-green-200 opacity-70' : ''}
                ${module.status === 'pending' ? 'bg-gray-50 border-gray-100 text-gray-400' : ''}
              `}
            >
              <span className="text-2xl mr-3">{module.icon}</span>
              <div>
                <h3 className={`text-sm font-medium ${module.status === 'active' ? 'text-blue-900' : 'text-gray-700'}`}>
                  {module.title}
                </h3>
                <p className="text-xs text-gray-500 mt-1 leading-tight">
                  {module.description}
                </p>
                {module.status === 'active' && (
                  <span className="inline-block mt-2 px-2 py-0.5 bg-blue-100 text-blue-700 text-[10px] font-bold rounded-full">
                    EM ANDAMENTO
                  </span>
                )}
                {module.status === 'completed' && (
                  <span className="inline-block mt-2 px-2 py-0.5 bg-green-100 text-green-700 text-[10px] font-bold rounded-full">
                    CONCLUÍDO
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-gray-100 bg-gray-50">
          <button
            onClick={() => {
              if(window.confirm("Tem certeza? Isso apagará todo o histórico da conversa.")) {
                onClearHistory();
              }
            }}
            className="w-full py-2 px-4 text-xs font-medium text-red-600 bg-white border border-red-200 rounded hover:bg-red-50 transition-colors"
          >
            Reiniciar Curso
          </button>
        </div>
      </div>
    </>
  );
};

export default Sidebar;
