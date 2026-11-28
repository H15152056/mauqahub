import { useLocation } from 'react-router-dom';
import { Bot } from 'lucide-react';
import { useAiAssistant } from '../context/AiAssistantContext';
import { AiChatPanel } from './AiChatPanel';

export function FloatingAiWidget() {
  const location = useLocation();
  const { isWidgetOpen, openWidget, closeWidget } = useAiAssistant();

  // Avoid duplicate chat widgets on the dedicated /ai-assistant page
  if (location.pathname === '/ai-assistant') {
    return null;
  }

  return (
    <>
      {!isWidgetOpen && (
        <button
          type="button"
          onClick={openWidget}
          aria-label="Open MauqaHub AI assistant"
          className="fixed bottom-4 right-4 z-40 inline-flex h-12 items-center gap-2 rounded-full border border-[var(--mh-orange)]/50 bg-[var(--mh-primary)] px-3.5 sm:px-4 text-sm font-semibold text-[var(--mh-primary-contrast)] shadow-lg transition-transform duration-150 hover:bg-[var(--mh-primary-hover)] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mh-primary)] cursor-pointer"
        >
          <Bot className="h-5 w-5 text-[var(--mh-orange)]" aria-hidden="true" />
          <span className="hidden sm:inline whitespace-nowrap">MauqaHub AI</span>
        </button>
      )}

      {isWidgetOpen && (
        <div
          role="dialog"
          aria-label="MauqaHub AI Assistant"
          className="fixed bottom-4 right-4 z-50 h-[min(78vh,600px)] w-[calc(100vw-2rem)] sm:w-[410px]"
        >
          <AiChatPanel variant="widget" onClose={closeWidget} onNavigate={closeWidget} />
        </div>
      )}
    </>
  );
}
