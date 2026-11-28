import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Maximize2, RotateCcw, Send, X } from 'lucide-react';
import {
  AI_DISCLAIMER_TEXT,
  AI_SUGGESTED_QUESTIONS,
  useAiAssistant,
} from '../context/AiAssistantContext';
import { AiMessageContent } from './AiMessageContent';
import { HZLogo } from './HZLogo';

interface AiChatPanelProps {
  variant?: 'page' | 'widget';
  onClose?: () => void;
  onNavigate?: () => void;
}

export function AiChatPanel({ variant = 'page', onClose, onNavigate }: AiChatPanelProps) {
  const { messages, isLoading, sendMessage, clearChat } = useAiAssistant();
  const [input, setInput] = useState<string>('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isLoading]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    setInput('');
    await sendMessage(trimmed);
  }

  async function handleSuggestedClick(question: string) {
    if (isLoading) return;
    await sendMessage(question);
  }

  const isWidget = variant === 'widget';
  const showAllSuggestions = messages.length <= 1;

  return (
    <section
      aria-label="MauqaHub AI Chat"
      className={`flex flex-col overflow-hidden rounded-2xl border border-[var(--mh-border)] bg-[var(--mh-card)] ${
        isWidget ? 'h-full shadow-xl' : 'min-h-[560px] max-h-[76vh]'
      }`}
    >
      {/* Assistant Header */}
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--mh-border)] bg-[var(--mh-card)] px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <HZLogo size="sm" className="shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="truncate font-display text-base font-bold text-[var(--mh-text)]">
                MauqaHub AI
              </h2>
              <span
                aria-hidden="true"
                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[var(--mh-orange)]/15 text-[var(--mh-orange)]"
              >
                <Bot className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="truncate text-xs text-[var(--mh-muted)]">
              Your personal opportunity assistant
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={clearChat}
            disabled={isLoading || messages.length <= 1}
            title="Clear chat"
            className="inline-flex min-h-[36px] items-center gap-1 whitespace-nowrap rounded-lg border border-[var(--mh-border)] bg-[var(--mh-bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--mh-text)] transition-colors hover:border-[var(--mh-primary)] disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span className={isWidget ? 'hidden sm:inline' : ''}>Clear</span>
          </button>

          {isWidget && (
            <Link
              to="/ai-assistant"
              onClick={onClose}
              title="Open full AI Assistant page"
              aria-label="Open full AI Assistant page"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--mh-border)] bg-[var(--mh-bg)] text-[var(--mh-muted)] transition-colors hover:border-[var(--mh-primary)] hover:text-[var(--mh-text)]"
            >
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}

          {isWidget && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close MauqaHub AI"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--mh-border)] bg-[var(--mh-bg)] text-[var(--mh-muted)] transition-colors hover:border-[var(--mh-primary)] hover:text-[var(--mh-text)] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      {/* Message History */}
      <div className="flex-1 space-y-4 overflow-y-auto bg-[var(--mh-bg)]/55 p-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[92%] sm:max-w-[85%] rounded-xl px-4 py-3 ${
                msg.role === 'user'
                  ? 'bg-[var(--mh-primary)] text-[var(--mh-primary-contrast)]'
                  : 'border border-[var(--mh-border)] bg-[var(--mh-card)] text-[var(--mh-text)]'
              }`}
            >
              {msg.role === 'user' ? (
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
              ) : (
                <AiMessageContent message={msg} onNavigate={onNavigate} />
              )}
            </div>
          </div>
        ))}

        {/* Initial Suggested Questions */}
        {showAllSuggestions && (
          <div className="pt-1">
            <p className="mb-2 text-xs font-semibold text-[var(--mh-muted)]">
              Try asking MauqaHub AI:
            </p>
            <div className="flex flex-wrap gap-2">
              {AI_SUGGESTED_QUESTIONS.map((question) => (
                <button
                  key={question}
                  type="button"
                  disabled={isLoading}
                  onClick={() => handleSuggestedClick(question)}
                  className="min-h-[38px] rounded-lg border border-[var(--mh-border)] bg-[var(--mh-card)] px-3 py-1.5 text-left text-xs font-semibold text-[var(--mh-text)] transition-colors hover:border-[var(--mh-primary)] hover:text-[var(--mh-primary)] disabled:opacity-60 cursor-pointer"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Loading Indicator */}
        {isLoading && (
          <div className="flex justify-start">
            <div className="rounded-xl border border-[var(--mh-border)] bg-[var(--mh-card)] px-4 py-3 text-xs font-semibold text-[var(--mh-muted)]">
              Searching MauqaHub opportunities...
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Input Form & Disclaimer */}
      <div className="shrink-0 border-t border-[var(--mh-border)] bg-[var(--mh-card)] p-3 sm:p-4">
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={1000}
            disabled={isLoading}
            placeholder="Describe your degree, field, or country..."
            aria-label="Ask MauqaHub AI"
            className="min-h-[44px] flex-1 rounded-lg border border-[var(--mh-border)] bg-[var(--mh-input-bg)] px-3.5 py-2 text-sm text-[var(--mh-text)] placeholder:text-[var(--mh-muted)] focus:border-[var(--mh-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--mh-primary)]/20 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            aria-label="Send message"
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--mh-primary)] px-4 py-2 text-sm font-semibold text-[var(--mh-primary-contrast)] transition-colors duration-150 hover:bg-[var(--mh-primary-hover)] disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>Send</span>
          </button>
        </form>

        <p className="mt-2 text-[11px] leading-snug text-[var(--mh-muted)]">{AI_DISCLAIMER_TEXT}</p>
      </div>
    </section>
  );
}
