import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Send, Sparkles, X } from 'lucide-react';
import type { AIMessage, ChildProfile, ScanResult } from '../types/tendly';
import { calculateAgeMonths } from '../lib/safetyEngine';
import { sendTendlyAIMessage } from '../lib/tendlyApi';

interface AiChatViewProps {
  activeChild: ChildProfile;
  messages: AIMessage[];
  attachedScan: ScanResult | null;
  recentScans: ScanResult[];
  isLiveMode: boolean;
  onClearAttachedScan: () => void;
  onSelectAttachedScan: (scan: ScanResult) => void;
  onAppendMessages: (newMessages: AIMessage[]) => void;
}

function renderFormattedLine(line: string, key: number): React.ReactNode {
  const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return (
    <span key={key}>
      {parts.map((part, idx) => {
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return (
            <strong key={idx} className="font-bold text-tendly-ink">
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
          return (
            <em key={idx} className="italic text-tendly-subink">
              {part.slice(1, -1)}
            </em>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </span>
  );
}

function renderFormattedMessage(content: string): React.ReactNode {
  const lines = content.split('\n');
  return (
    <div className="space-y-1.5 text-sm leading-relaxed">
      {lines.map((rawLine, index) => {
        const line = rawLine.trim();
        if (!line) return <div key={index} className="h-1" />;
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <div key={index} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-tendly-green-dark" />
              <span>{renderFormattedLine(line.slice(2), index)}</span>
            </div>
          );
        }
        if (
          line.startsWith('*') &&
          !line.startsWith('**') &&
          line.endsWith('*') &&
          !line.endsWith('**') &&
          line.length > 2
        ) {
          return (
            <p key={index} className="text-[11px] italic text-tendly-muted">
              {line.slice(1, -1)}
            </p>
          );
        }
        return <p key={index}>{renderFormattedLine(line, index)}</p>;
      })}
    </div>
  );
}

export const AiChatView: React.FC<AiChatViewProps> = ({
  activeChild,
  messages,
  attachedScan,
  recentScans,
  isLiveMode,
  onClearAttachedScan,
  onSelectAttachedScan,
  onAppendMessages,
}) => {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [responseSource, setResponseSource] = useState<'live' | 'supabase' | 'offline' | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const ageMonths = calculateAgeMonths(activeChild.birth_date);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  const suggestedPrompts = attachedScan
    ? [
        `Is there a safer alternative to ${attachedScan.item_name} for ${activeChild.name}?`,
        `Why did Tendly rate ${attachedScan.item_name} as ${attachedScan.verdict}?`,
        `How should I prepare or replace this at ${ageMonths} months?`,
      ]
    : [
        `Safe snack ideas for ${activeChild.name} at ${ageMonths} months`,
        `Which plastic recycling codes are safe for toddler cups?`,
        `Choking-safe fruit prep tips for ${ageMonths}m`,
      ];

  const handleSend = async (textOverride?: string) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || sending) return;

    const userMsg: AIMessage = {
      id: crypto.randomUUID(),
      child_id: activeChild.id,
      scan_log_id: attachedScan?.id ?? null,
      role: 'user',
      content: trimmed,
      created_at: new Date().toISOString(),
    };

    onAppendMessages([userMsg]);
    if (!textOverride) setInput('');
    setSending(true);

    try {
      const reply = await sendTendlyAIMessage(
        {
          child: activeChild,
          message: trimmed,
          history: [...messages, userMsg],
          scanContext: attachedScan,
        },
        isLiveMode
      );

      setResponseSource(reply.mode);
      onAppendMessages([
        {
          id: crypto.randomUUID(),
          child_id: activeChild.id,
          scan_log_id: attachedScan?.id ?? null,
          role: 'assistant',
          content: reply.content,
          created_at: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      onAppendMessages([
        {
          id: crypto.randomUUID(),
          child_id: activeChild.id,
          scan_log_id: attachedScan?.id ?? null,
          role: 'assistant',
          content:
            err instanceof Error
              ? `Sorry, I hit an issue reaching Tendly AI: ${err.message}`
              : 'Sorry, I could not process that request right now.',
          created_at: new Date().toISOString(),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100dvh-160px)] flex-col px-4 pt-2 pb-5">
      {/* Header & Child Context Pill */}
      <div className="px-1">
        <div className="flex items-center justify-between gap-2">
          <h1 className="font-heading text-2xl font-extrabold text-tendly-ink">Tendly AI</h1>
          <div className="flex items-center gap-1.5">
            {responseSource && (
              <span
                className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                  responseSource === 'offline'
                    ? 'bg-tendly-amber-soft text-tendly-amber'
                    : 'bg-tendly-forest text-white'
                }`}
              >
                {responseSource === 'offline' ? 'Offline' : 'Live AI'}
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-full bg-tendly-sage px-3 py-1 text-[11px] font-bold text-tendly-forest">
              <Sparkles className="h-3 w-3 text-tendly-green" />
              {activeChild.name} · {ageMonths}m
            </span>
          </div>
        </div>
        <p className="mt-0.5 text-xs text-tendly-muted">
          Grounded in {activeChild.name}&apos;s age, allergies ({activeChild.allergies.join(', ') || 'none'}), and sensitivities.
        </p>
      </div>

      {/* Attached ScanResult Context Card */}
      {attachedScan ? (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-[22px] border border-tendly-green/35 bg-tendly-sage p-3.5 shadow-editorial">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  attachedScan.verdict === 'SAFE'
                    ? 'bg-tendly-mint text-tendly-forest'
                    : attachedScan.verdict === 'CAUTION'
                      ? 'bg-tendly-amber-soft text-tendly-amber'
                      : 'bg-tendly-crimson-soft text-tendly-crimson'
                }`}
              >
                {attachedScan.verdict}
              </span>
              <span className="text-[11px] font-semibold text-tendly-muted">Attached scan context</span>
            </div>
            <div className="mt-1 truncate text-xs font-bold text-tendly-ink">
              {attachedScan.item_name}
            </div>
          </div>
          <button
            type="button"
            onClick={onClearAttachedScan}
            aria-label="Detach scan context"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-tendly-canvas text-tendly-muted hover:text-tendly-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        recentScans.length > 0 && (
          <div className="no-scrollbar mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
            <span className="shrink-0 text-[11px] font-semibold text-tendly-muted">Attach scan:</span>
            {recentScans.slice(0, 3).map((scan) => (
              <button
                key={scan.id}
                type="button"
                onClick={() => onSelectAttachedScan(scan)}
                className="min-h-[36px] shrink-0 rounded-full border border-tendly-line bg-white px-3 text-[11px] font-medium text-tendly-subink transition hover:border-tendly-green/40 hover:bg-tendly-mint-soft"
              >
                {scan.item_name}
              </button>
            ))}
          </div>
        )
      )}

      {/* Conversation Thread */}
      <div className="mt-3 flex-1 space-y-3">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[88%] rounded-[24px] px-4 py-3 shadow-editorial ${
                  isUser
                    ? 'bg-tendly-forest text-white'
                    : 'bg-white text-tendly-ink border border-white'
                }`}
              >
                {!isUser && (
                  <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-tendly-green-dark">
                    <Sparkles className="h-3 w-3" />
                    Tendly AI
                  </div>
                )}
                {isUser ? (
                  <p className="text-sm leading-relaxed">{msg.content}</p>
                ) : (
                  renderFormattedMessage(msg.content)
                )}
              </div>
            </div>
          );
        })}

        {sending && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-2 rounded-[24px] bg-white px-4 py-3 text-xs font-medium text-tendly-muted shadow-editorial">
              <Loader2 className="h-4 w-4 animate-spin text-tendly-green-dark" />
              Checking {activeChild.name}&apos;s profile...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Suggested Prompts */}
      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-2">
        {suggestedPrompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => void handleSend(prompt)}
            className="min-h-[44px] shrink-0 rounded-full border border-tendly-green/25 bg-tendly-mint-soft px-3.5 py-2 text-xs font-semibold text-tendly-forest transition hover:bg-tendly-mint"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend();
        }}
        className="mt-2 flex items-center gap-2 rounded-full bg-white p-1.5 shadow-pill"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Ask about food, labels, or ${activeChild.name}...`}
          aria-label="Ask Tendly AI"
          className="min-h-[44px] flex-1 bg-transparent px-4 text-xs text-tendly-ink placeholder:text-tendly-muted focus:outline-none"
        />
        <button
          type="submit"
          disabled={!input.trim() || sending}
          aria-label="Send message"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-tendly-green-dark text-white transition hover:bg-tendly-forest disabled:opacity-45"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
};
