import { ChatSession, Message, Module } from './types';
import { INITIAL_MODULES } from './constants';

// Updated Collection Name as requested
const STORAGE_KEY = 'Mentoria_Analise_de_Dados_Historico';

// Legacy keys for migration
const LEGACY_KEY_V3 = 'google_analytics_mentor_data_v3';
const LEGACY_KEY_V2 = 'google_analytics_mentor_data_v2';
const LEGACY_KEY_V1 = 'google_analytics_mentor_data_v1';

export const generateId = () => Math.random().toString(36).substring(2, 10);

export const generateSessionId = () => {
  const now = new Date();
  // Create ID based on date: sessao_YYYY-MM-DD_HH-mm-ss
  const timestamp = now.toISOString().replace(/[:.]/g, '-');
  return `sessao_${timestamp}`;
};

export const createNewSession = (title: string = 'Nova Aula'): ChatSession => ({
  id: generateSessionId(), // Date-based ID
  title,
  lastModified: Date.now(),
  messages: [],
  modules: INITIAL_MODULES,
  isPaused: false
});

// Helper to debounce save operations
export function debounce<T extends (...args: any[]) => void>(func: T, wait: number): T {
  let timeout: ReturnType<typeof setTimeout>;
  return ((...args: any[]) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  }) as T;
}

const migrateLegacyData = (): ChatSession[] => {
    try {
        // Try V3
        const v3Raw = localStorage.getItem(LEGACY_KEY_V3);
        if (v3Raw) {
             const parsed = JSON.parse(v3Raw);
             return parsed.sessions || [];
        }
        
        // Try V2
        const v2Raw = localStorage.getItem(LEGACY_KEY_V2);
        if (v2Raw) {
            const parsed = JSON.parse(v2Raw);
            return (parsed.sessions || []).map((s: any) => ({
                ...s,
                messages: s.messages.map((m: any) => ({ ...m, id: m.id || generateId() }))
            }));
        }

        // Try V1
        const v1Raw = localStorage.getItem(LEGACY_KEY_V1);
        if (v1Raw) {
             const data = JSON.parse(v1Raw);
             return [{
                id: generateSessionId(),
                title: 'Aula Restaurada',
                lastModified: Date.now(),
                messages: (data.messages || []).map((m: any) => ({...m, id: generateId()})),
                modules: data.modules || INITIAL_MODULES
            }];
        }
    } catch (e) {
        console.error("Migration failed", e);
    }
    return [];
};

export const loadSessions = (): { sessions: ChatSession[], lastId?: string } => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { 
          sessions: parsed.sessions || [], 
          lastId: parsed.currentSessionId 
      };
    }

    // If new collection is empty, try to migrate from old ones so user doesn't lose data
    const migratedSessions = migrateLegacyData();
    if (migratedSessions.length > 0) {
        return { sessions: migratedSessions };
    }

  } catch (e) {
    console.error("Error loading sessions", e);
  }
  
  return { sessions: [] };
};

export const saveSessionsNow = (sessions: ChatSession[], currentSessionId: string) => {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            sessions,
            currentSessionId
        }));
    } catch (e) {
        console.error("Error saving sessions", e);
    }
};

export const saveSessionsDebounced = debounce(saveSessionsNow, 500);

export const clearAllHistory = () => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LEGACY_KEY_V3);
    localStorage.removeItem(LEGACY_KEY_V2);
    localStorage.removeItem(LEGACY_KEY_V1);
};
