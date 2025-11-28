export interface Message {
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

export interface ChatState {
  messages: Message[];
  currentModuleId: string;
}
