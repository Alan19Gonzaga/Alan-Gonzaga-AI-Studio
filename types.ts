export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export interface Module {
  id: string;
  title: string;
  description: string;
  icon: string;
  status: 'pending' | 'active' | 'completed';
}

export enum AnalyticsPhase {
  ASK = 'Perguntar',
  PREPARE = 'Preparar',
  PROCESS = 'Processar',
  ANALYZE = 'Analisar',
  SHARE = 'Compartilhar',
  ACT = 'Agir'
}

export interface ChatSession {
  id: string;
  title: string;
  lastModified: number;
  messages: Message[];
  modules: Module[];
  summary?: string;
  isPaused?: boolean;
}

export interface ChatState {
  sessions: ChatSession[];
  currentSessionId: string;
}
