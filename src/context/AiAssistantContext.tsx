import { createContext, ReactNode, useCallback, useContext, useState } from 'react';
import { askMauqaHubAi } from '../lib/aiClient';
import { AiChatHistoryItem, AiChatMessage } from '../types/ai';

export const AI_WELCOME_MESSAGE =
  "Hello! I'm MauqaHub AI. I can help you explore jobs, internships, scholarships, and career opportunities.";

export const AI_DISCLAIMER_TEXT =
  'MauqaHub AI provides informational guidance. Always verify opportunity details and eligibility through the official source.';

export const AI_SUGGESTED_QUESTIONS: string[] = [
  'Find jobs according to my education',
  "Find scholarships for Master's students",
  'Find internships in Pakistan',
  'Explore opportunities abroad',
  'Help me choose a career field',
  'Help me prepare a CV',
];

function createWelcomeMessage(): AiChatMessage {
  return {
    id: 'welcome-message',
    role: 'assistant',
    content: AI_WELCOME_MESSAGE,
  };
}

interface AiAssistantContextValue {
  messages: AiChatMessage[];
  isWidgetOpen: boolean;
  isLoading: boolean;
  openWidget: () => void;
  closeWidget: () => void;
  toggleWidget: () => void;
  sendMessage: (rawText: string) => Promise<void>;
  clearChat: () => void;
}

const AiAssistantContext = createContext<AiAssistantContextValue | null>(null);

export function AiAssistantProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<AiChatMessage[]>([createWelcomeMessage()]);
  const [isWidgetOpen, setIsWidgetOpen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const openWidget = useCallback(() => setIsWidgetOpen(true), []);
  const closeWidget = useCallback(() => setIsWidgetOpen(false), []);
  const toggleWidget = useCallback(() => setIsWidgetOpen((prev) => !prev), []);

  const clearChat = useCallback(() => {
    setMessages([createWelcomeMessage()]);
  }, []);

  const sendMessage = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || isLoading) return;

      const userMsg: AiChatMessage = {
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        role: 'user',
        content: trimmed,
      };

      const historySnapshot: AiChatHistoryItem[] = messages
        .filter((m) => m.id !== 'welcome-message' && !m.error)
        .slice(-8)
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      setMessages((prev) => [...prev, userMsg]);
      setIsLoading(true);

      try {
        const response = await askMauqaHubAi(trimmed, historySnapshot);
        const assistantMsg: AiChatMessage = {
          id: `assistant-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          role: 'assistant',
          content: response.reply,
          recommendations: response.recommendations,
          suggestedFields: response.suggestedFields,
          followUpPrompt: response.followUpPrompt,
          disclaimer: response.disclaimer,
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } catch (err) {
        const errorText =
          err instanceof Error
            ? err.message
            : 'Unable to reach MauqaHub AI right now. Please try again.';
        const errorMsg: AiChatMessage = {
          id: `assistant-err-${Date.now()}`,
          role: 'assistant',
          content: errorText,
          error: true,
        };
        setMessages((prev) => [...prev, errorMsg]);
      } finally {
        setIsLoading(false);
      }
    },
    [isLoading, messages]
  );

  return (
    <AiAssistantContext.Provider
      value={{
        messages,
        isWidgetOpen,
        isLoading,
        openWidget,
        closeWidget,
        toggleWidget,
        sendMessage,
        clearChat,
      }}
    >
      {children}
    </AiAssistantContext.Provider>
  );
}

export function useAiAssistant(): AiAssistantContextValue {
  const ctx = useContext(AiAssistantContext);
  if (!ctx) {
    throw new Error('useAiAssistant must be used within AiAssistantProvider');
  }
  return ctx;
}
