import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { AiChatMessage } from '../types/ai';
import { formatDeadline } from '../types/opportunity';

function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[var(--mh-text)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function SafeStructuredText({ text }: { text: string }) {
  const normalized = text
    .replace(/\s+(#{2,3}\s+)/g, '\n$1')
    .replace(/\s+-\s+(?=[A-Z0-9*])/g, '\n- ');
  const lines = normalized.split('\n');
  const blocks: Array<
    | { kind: 'heading'; text: string }
    | { kind: 'list'; items: string[] }
    | { kind: 'paragraph'; text: string }
  > = [];

  let currentList: string[] = [];

  function flushList() {
    if (currentList.length > 0) {
      blocks.push({ kind: 'list', items: currentList });
      currentList = [];
    }
  }

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }

    if (line.startsWith('### ') || line.startsWith('## ')) {
      flushList();
      blocks.push({ kind: 'heading', text: line.replace(/^#{2,3}\s+/, '') });
      continue;
    }

    if (line.startsWith('- ') || line.startsWith('* ')) {
      currentList.push(line.slice(2).trim());
      continue;
    }

    flushList();
    blocks.push({ kind: 'paragraph', text: line });
  }
  flushList();

  return (
    <div className="space-y-2 text-sm leading-relaxed text-[var(--mh-text)]">
      {blocks.map((block, idx) => {
        if (block.kind === 'heading') {
          return (
            <h4 key={idx} className="pt-1 font-display text-sm font-bold text-[var(--mh-text)]">
              {renderInlineBold(block.text)}
            </h4>
          );
        }
        if (block.kind === 'list') {
          return (
            <ul key={idx} className="list-disc space-y-1 pl-4 text-sm text-[var(--mh-text)]">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>{renderInlineBold(item)}</li>
              ))}
            </ul>
          );
        }
        return <p key={idx}>{renderInlineBold(block.text)}</p>;
      })}
    </div>
  );
}

interface AiMessageContentProps {
  message: AiChatMessage;
  onNavigate?: () => void;
}

export function AiMessageContent({ message, onNavigate }: AiMessageContentProps) {
  const recommendations = message.recommendations ?? [];
  const suggestedFields = message.suggestedFields ?? [];

  return (
    <div className="space-y-3">
      {message.error ? (
        <p className="text-sm font-medium text-[var(--mh-error)]">{message.content}</p>
      ) : (
        <SafeStructuredText text={message.content} />
      )}

      {/* Text-only opportunity recommendation cards (no thumbnails) */}
      {recommendations.length > 0 && (
        <div className="space-y-2.5 pt-1">
          {recommendations.map(({ opportunity, whyItMatches }) => (
            <article
              key={opportunity.id}
              className="rounded-lg border border-[var(--mh-border)] bg-[var(--mh-bg)] p-3.5"
            >
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold text-[var(--mh-muted)]">
                <span className="text-[var(--mh-primary)]">{opportunity.type}</span>
                <span aria-hidden="true">·</span>
                <span>{opportunity.category}</span>
              </div>

              <h5 className="mt-1 font-display text-sm font-bold leading-snug text-[var(--mh-text)]">
                {opportunity.title}
              </h5>

              <p className="mt-0.5 text-xs font-semibold text-[var(--mh-text)]">
                {opportunity.company}
              </p>

              <p className="mt-1 text-xs text-[var(--mh-muted)]">
                {opportunity.country} · Deadline: {formatDeadline(opportunity.deadline)}
              </p>

              <p className="mt-2 text-xs leading-relaxed text-[var(--mh-muted)]">
                <span className="font-semibold text-[var(--mh-text)]">Why it matches: </span>
                {whyItMatches}
              </p>

              <div className="mt-2.5">
                <Link
                  to={`/jobs/${opportunity.id}`}
                  onClick={onNavigate}
                  className="inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-md bg-[var(--mh-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--mh-primary-contrast)] transition-colors duration-150 hover:bg-[var(--mh-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mh-primary)]"
                >
                  View Details
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Related MauqaHub Career Fields */}
      {suggestedFields.length > 0 && (
        <div className="pt-1">
          <p className="mb-1.5 text-xs font-semibold text-[var(--mh-muted)]">
            Related MauqaHub fields:
          </p>
          <div className="flex flex-wrap gap-2">
            {suggestedFields.map((field) => (
              <Link
                key={field.slug}
                to={`/jobs/${field.slug}`}
                onClick={onNavigate}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--mh-border)] bg-[var(--mh-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--mh-primary)] transition-colors hover:border-[var(--mh-primary)]"
              >
                {field.name}
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
      )}

      {message.followUpPrompt && (
        <p className="text-xs italic text-[var(--mh-muted)]">{message.followUpPrompt}</p>
      )}
    </div>
  );
}
