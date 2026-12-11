import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Mic, MicOff, Radio, Send } from 'lucide-react';
import {
  RoomChatMessage,
  VOICE_RANGE_LABELS,
  VoiceRangeMode,
} from '../data/friendrTypes';

interface ChatHudProps {
  roomTitle: string;
  messages: RoomChatMessage[];
  chatOpen: boolean;
  focusNonce: number;
  isTalking: boolean;
  voiceRange: VoiceRangeMode;
  micLevel: number;
  onToggleChat: () => void;
  onSendChat: (text: string) => void;
  onStartTalking: () => void;
  onStopTalking: () => void;
  onCycleVoiceRange: () => void;
}

export const ChatHud: React.FC<ChatHudProps> = ({
  roomTitle,
  messages,
  chatOpen,
  focusNonce,
  isTalking,
  voiceRange,
  micLevel,
  onToggleChat,
  onSendChat,
  onStartTalking,
  onStopTalking,
  onCycleVoiceRange,
}) => {
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (chatOpen && focusNonce > 0) {
      inputRef.current?.focus();
    }
  }, [chatOpen, focusNonce]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, chatOpen]);

  return (
    <div className="fixed left-4 bottom-24 sm:bottom-28 z-20 w-[min(340px,calc(100vw-32px))] flex flex-col gap-1.5 pointer-events-auto">
      {/* Compact Voice Bar (PTT T + Range R) */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onPointerDown={onStartTalking}
          onPointerUp={onStopTalking}
          onPointerLeave={onStopTalking}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border shadow-sm transition-colors cursor-pointer select-none ${
            isTalking
              ? 'bg-[#9D7CF4] border-[#9D7CF4] text-white'
              : 'bg-[#FFFFFF]/[0.96] border-[#181A1F]/12 text-[#181A1F] hover:bg-[#F6F3FE]'
          }`}
        >
          {isTalking ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5 text-[#68707D]" />}
          <span>{isTalking ? `Speaking (${Math.round(micLevel * 100)}%)` : 'Hold PTT (T)'}</span>
        </button>

        <button
          type="button"
          onClick={onCycleVoiceRange}
          className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium bg-[#FFFFFF]/[0.96] border border-[#181A1F]/12 text-[#181A1F] rounded-lg shadow-sm hover:bg-[#E5F4FC] cursor-pointer"
        >
          <Radio className="w-3.5 h-3.5 text-[#7ED0F5]" />
          <span>{VOICE_RANGE_LABELS[voiceRange]} (R)</span>
        </button>
      </div>

      {/* Collapsible Public Room Chat */}
      <div className="bg-[#FFFFFF]/[0.96] border border-[#181A1F]/12 rounded-xl shadow-md overflow-hidden">
        <button
          type="button"
          onClick={onToggleChat}
          className="w-full px-3 py-2 flex items-center justify-between text-xs font-semibold text-[#181A1F] border-b border-[#181A1F]/8 cursor-pointer"
        >
          <span className="truncate">Room Chat · {roomTitle}</span>
          <span className="flex items-center gap-1 text-[11px] font-mono text-[#68707D] shrink-0">
            C {chatOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </span>
        </button>

        {chatOpen && (
          <div className="p-2.5 space-y-2">
            <div ref={scrollRef} className="max-h-36 overflow-y-auto arch-scroll space-y-1 pr-1">
              {messages.length === 0 ? (
                <p className="text-[11px] text-[#68707D] py-2">
                  No messages in this room yet. Say hi!
                </p>
              ) : (
                messages.slice(-25).map((m) => (
                  <div key={m.id} className="text-[11px] leading-snug">
                    <span
                      className={`font-semibold ${
                        m.system ? 'text-[#9D7CF4]' : 'text-[#181A1F]'
                      }`}
                    >
                      {m.senderName}
                    </span>
                    {m.senderVerified && !m.system && (
                      <span className="ml-0.5 text-[10px] font-bold text-[#2BA866]">✓</span>
                    )}
                    <span className="text-[#68707D]">: </span>
                    <span className="text-[#393E47]">{m.text}</span>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!draft.trim()) return;
                onSendChat(draft);
                setDraft('');
              }}
              className="flex gap-1.5"
            >
              <input
                ref={inputRef}
                type="text"
                maxLength={160}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Message room..."
                className="flex-1 px-2.5 py-1.5 text-xs bg-[#FAFAF7] border border-[#181A1F]/12 rounded-lg focus:outline-none focus:border-[#F28FB1]"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="px-2.5 py-1.5 bg-[#181A1F] text-white rounded-lg hover:bg-[#2B303A] cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
