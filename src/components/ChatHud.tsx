import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, Mic, MicOff, Radio, Send, X } from 'lucide-react';
import {
  PeerAvatarState,
  RoomChatMessage,
  VOICE_RANGE_LABELS,
  VoiceRangeMode,
} from '../data/friendrTypes';

interface ChatHudProps {
  roomTitle: string;
  messages: RoomChatMessage[];
  peersInRoom: PeerAvatarState[];
  mutedIds: string[];
  chatOpen: boolean;
  focusNonce: number;
  isTalking: boolean;
  selfMuted: boolean;
  voiceRange: VoiceRangeMode;
  micLevel: number;
  onToggleChat: () => void;
  onSendChat: (text: string, channel: 'room' | 'nearby') => void;
  onStartTalking: () => void;
  onStopTalking: () => void;
  onToggleSelfMute: () => void;
  onCycleVoiceRange: () => void;
  onOpenPrivateMessaging: () => void;
}

const SHORT_RANGE_LABEL: Record<VoiceRangeMode, string> = {
  whisper: 'Whisper',
  normal: 'Normal',
  lounge: 'Lounge',
};

export const ChatHud: React.FC<ChatHudProps> = ({
  roomTitle,
  messages,
  peersInRoom,
  mutedIds,
  chatOpen,
  focusNonce,
  isTalking,
  selfMuted,
  voiceRange,
  micLevel,
  onToggleChat,
  onSendChat,
  onStartTalking,
  onStopTalking,
  onToggleSelfMute,
  onCycleVoiceRange,
  onOpenPrivateMessaging,
}) => {
  const [draft, setDraft] = useState('');
  const [channel, setChannel] = useState<'room' | 'nearby'>('room');
  const [seenCount, setSeenCount] = useState<number>(messages.length);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const activeSpeakers = peersInRoom.filter(
    (p) => p.isTalking && !mutedIds.includes(p.id),
  );

  useEffect(() => {
    if (chatOpen) {
      setSeenCount(messages.length);
    }
  }, [chatOpen, messages.length]);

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

  const unreadChat = chatOpen ? 0 : Math.max(0, messages.length - seenCount);
  const filteredMessages = messages.filter((m) =>
    channel === 'nearby' ? m.channel === 'nearby' : true,
  );

  return (
    <div className="fixed left-3 bottom-[78px] z-20 flex flex-col items-start gap-2 pointer-events-none max-w-[calc(100vw-24px)]">
      {/* Active Speakers Indicator (only shown when peers are speaking) */}
      {activeSpeakers.length > 0 && (
        <div className="pointer-events-auto px-2.5 py-1 rounded-lg bg-[#FFFFFF]/[0.96] border border-[#9D7CF4]/45 text-[11px] text-[#6242BA] font-medium shadow-sm">
          Speaking: {activeSpeakers.map((s) => s.loadout.displayName).join(', ')}
        </div>
      )}

      {/* Expandable Chat Panel (VIEW 22: Room / Nearby / Private DM) */}
      {chatOpen && (
        <div className="pointer-events-auto w-[min(320px,calc(100vw-24px))] bg-[#FFFFFF]/[0.97] border border-[#181A1F]/12 rounded-xl shadow-lg overflow-hidden">
          <div className="px-3 py-2 flex items-center justify-between border-b border-[#181A1F]/8">
            <span className="text-xs font-semibold text-[#181A1F] truncate">
              {roomTitle}
            </span>
            <button
              type="button"
              onClick={onToggleChat}
              aria-label="Close Chat"
              className="p-1 rounded-md text-[#68707D] hover:bg-[#F4F4EF] hover:text-[#181A1F] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-2.5 space-y-2">
            <div className="flex items-center gap-1 bg-[#FAFAF7] p-0.5 rounded-lg text-[11px]">
              <button
                type="button"
                onClick={() => setChannel('room')}
                className={`flex-1 py-1 rounded-md font-medium whitespace-nowrap cursor-pointer ${
                  channel === 'room' ? 'bg-[#FFFFFF] shadow-xs text-[#181A1F]' : 'text-[#68707D]'
                }`}
              >
                Room
              </button>
              <button
                type="button"
                onClick={() => setChannel('nearby')}
                className={`flex-1 py-1 rounded-md font-medium whitespace-nowrap cursor-pointer ${
                  channel === 'nearby' ? 'bg-[#FFFFFF] shadow-xs text-[#181A1F]' : 'text-[#68707D]'
                }`}
              >
                Nearby
              </button>
              <button
                type="button"
                onClick={onOpenPrivateMessaging}
                className="flex-1 py-1 rounded-md font-medium text-[#6242BA] hover:bg-[#FFFFFF] whitespace-nowrap cursor-pointer"
              >
                Private DM
              </button>
            </div>

            <div
              ref={scrollRef}
              className="max-h-36 [@media(max-height:520px)]:max-h-16 overflow-y-auto arch-scroll space-y-1 pr-1"
            >
              {filteredMessages.length === 0 ? (
                <p className="text-[11px] text-[#68707D] py-2">
                  No {channel} messages yet.
                </p>
              ) : (
                filteredMessages.slice(-30).map((m) => (
                  <div key={m.id} className="text-[11px] leading-snug break-words">
                    <span className="font-semibold text-[#181A1F]">{m.senderName}</span>
                    {m.senderVerified && (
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
                onSendChat(draft, channel);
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
                placeholder={`Message ${channel}...`}
                className="flex-1 min-h-[34px] px-2.5 py-1 text-xs bg-[#FAFAF7] border border-[#181A1F]/12 rounded-lg focus:outline-none focus:border-[#F28FB1]"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="min-h-[34px] px-2.5 py-1 bg-[#181A1F] text-white rounded-lg hover:bg-[#2B303A] cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Minimal Bottom-Left Bar: Chat (C) + Voice PTT (T) + Voice Range (R) */}
      <div className="pointer-events-auto flex items-center gap-1 p-1 bg-[#FFFFFF]/[0.96] border border-[#181A1F]/12 rounded-xl shadow-md">
        <button
          type="button"
          onClick={onToggleChat}
          title="Toggle Chat (C)"
          className={`relative min-h-[36px] sm:min-h-[34px] flex items-center gap-1.5 px-2.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            chatOpen
              ? 'bg-[#181A1F] text-white'
              : 'text-[#181A1F] hover:bg-[#F4F4EF]'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Chat</span>
          <span className="hidden md:inline font-mono text-[10px] opacity-65">C</span>
          {unreadChat > 0 && (
            <span className="min-w-[16px] h-4 px-1 rounded-full bg-[#F28FB1] text-[#181A1F] text-[10px] font-bold flex items-center justify-center">
              {unreadChat > 9 ? '9+' : unreadChat}
            </span>
          )}
        </button>

        <span className="w-px h-5 bg-[#181A1F]/10" aria-hidden="true" />

        <button
          type="button"
          disabled={selfMuted}
          onPointerDown={onStartTalking}
          onPointerUp={onStopTalking}
          onPointerLeave={onStopTalking}
          title="Push-to-Talk (Hold T)"
          className={`min-h-[36px] sm:min-h-[34px] flex items-center gap-1.5 px-2.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer select-none disabled:opacity-45 ${
            isTalking && !selfMuted
              ? 'bg-[#9D7CF4] text-white'
              : 'text-[#181A1F] hover:bg-[#F6F3FE]'
          }`}
        >
          {isTalking && !selfMuted ? (
            <Mic className="w-3.5 h-3.5" />
          ) : (
            <MicOff className="w-3.5 h-3.5 text-[#68707D]" />
          )}
          <span>
            {selfMuted
              ? 'Muted'
              : isTalking
                ? `${Math.round(micLevel * 100)}%`
                : 'Talk'}
          </span>
          <span className="hidden md:inline font-mono text-[10px] opacity-65">T</span>
        </button>

        <button
          type="button"
          onClick={onCycleVoiceRange}
          title={`Voice Range: ${VOICE_RANGE_LABELS[voiceRange]} (R)`}
          className="min-h-[36px] sm:min-h-[34px] flex items-center gap-1 px-2 text-xs font-medium text-[#181A1F] hover:bg-[#E5F4FC] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Radio className="w-3.5 h-3.5 text-[#267AA8]" />
          <span className="hidden sm:inline">{SHORT_RANGE_LABEL[voiceRange]}</span>
          <span className="hidden md:inline font-mono text-[10px] text-[#68707D]">R</span>
        </button>

        <button
          type="button"
          onClick={onToggleSelfMute}
          title={selfMuted ? 'Unmute Microphone' : 'Mute Microphone'}
          aria-label={selfMuted ? 'Unmute Microphone' : 'Mute Microphone'}
          className={`min-h-[36px] sm:min-h-[34px] px-2 rounded-lg transition-colors shrink-0 cursor-pointer ${
            selfMuted
              ? 'bg-[#FCE8EF] text-[#B63D69]'
              : 'text-[#68707D] hover:bg-[#F4F4EF] hover:text-[#181A1F]'
          }`}
        >
          {selfMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
};
