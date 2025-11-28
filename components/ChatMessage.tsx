import React from 'react';
import { Message } from '../types';

interface ChatMessageProps {
  message: Message;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
  const isUser = message.role === 'user';

  // Simple formatter to handle bold text and newlines from Markdown
  const formatText = (text: string) => {
    return text.split('\n').map((line, i) => {
      // Replace **bold** with <strong>bold</strong>
      const parts = line.split(/(\*\*.*?\*\*)/g);
      return (
        <p key={i} className={`min-h-[1em] ${i > 0 ? 'mt-2' : ''}`}>
          {parts.map((part, j) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              return <strong key={j}>{part.slice(2, -2)}</strong>;
            }
            return part;
          })}
        </p>
      );
    });
  };

  return (
    <div className={`flex w-full mb-6 ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex max-w-[85%] md:max-w-[70%] ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        
        {/* Avatar */}
        <div className={`
          flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm
          ${isUser ? 'ml-3 bg-blue-600 text-white' : 'mr-3 bg-indigo-100 text-indigo-700 border border-indigo-200'}
        `}>
          {isUser ? 'Você' : 'Prof'}
        </div>

        {/* Bubble */}
        <div className={`
          p-4 rounded-2xl shadow-sm text-sm md:text-base leading-relaxed
          ${isUser 
            ? 'bg-blue-600 text-white rounded-tr-none' 
            : 'bg-white text-gray-800 border border-gray-100 rounded-tl-none'}
        `}>
          {formatText(message.text)}
        </div>
      </div>
    </div>
  );
};

export default ChatMessage;
