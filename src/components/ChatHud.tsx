import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Mic, MicOff, Radio, Send, Settings } from 'lucide-react';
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
  onOpenVoiceSettings: () => void;
  onOpenPrivateMessaging: () => void;
}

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
  onOpenVoiceSettings,
  onOpenPrivateMessaging,
}) => {
  const [draft, setDraft] = useState('');
  const [channel, setChannel] = useState<'room' | 'nearby'>('room');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const activeSpeakers = peersInRoom.filter(
    (p) => p.isTalking && !mutedIds.includes(p.id),
  );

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

  const filteredMessages = messages.filter((m) =>
    channel === 'nearby' ? m.channel === 'nearby' : true,
  );

  return (
    <div className="fixed left-3 sm:left-4 bottom-[104px] sm:bottom-28 z-20 w-[min(336px,calc(100vw-24px))] flex flex-col gap-1.5 pointer-events-auto [@media(max-height:520px)]:bottom-16 [@media(max-height:520px)]:w-[270px]">
      {/* Voice Interface Bar (VIEW 23: Mic status, PTT T, Voice Range R, Active Speakers, Mute, Audio Settings) */}
      <div className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          disabled={selfMuted}
          onPointerDown={onStartTalking}
          onPointerUp={onStopTalking}
          onPointerLeave={onStopTalking}
          className={`min-h-[34px] flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-lg border shadow-sm transition-colors cursor-pointer select-none disabled:opacity-50 ${
            isTalking && !selfMuted
              ? 'bg-[#9D7CF4] border-[#9D7CF4] text-white'
              : 'bg-[#FFFFFF]/[0.96] border-[#181A1F]/12 text-[#181A1F] hover:bg-[#F6F3FE]'
          }`}
        >
          {isTalking && !selfMuted ? (
            <Mic className="w-3.5 h-3.5" />
          ) : (
            <MicOff className="w-3.5 h-3.5 text-[#68707D]" />
          )}
          <span>
            {selfMuted
              ? 'Mic Muted'
              : isTalking
                ? `Speaking (${Math.round(micLevel * 100)}%)`
                : 'PTT (T)'}
          </span>
        </button>

        <button
          type="button"
          onClick={onCycleVoiceRange}
          className="min-h-[34px] flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-[#FFFFFF]/[0.96] border border-[#181A1F]/12 text-[#181A1F] rounded-lg shadow-sm hover:bg-[#E5F4FC] cursor-pointer"
        >
          <Radio className="w-3.5 h-3.5 text-[#267AA8]" />
          <span>{VOICE_RANGE_LABELS[voiceRange]} (R)</span>
        </button>

        <button
          type="button"
          onClick={onToggleSelfMute}
          title={selfMuted ? 'Unmute Mic' : 'Mute Mic'}
          className={`min-h-[34px] px-2 py-1 text-[11px] rounded-lg border shadow-sm cursor-pointer ${
            selfMuted
              ? 'bg-[#FCE8EF] border-[#F28FB1] text-[#B63D69]'
              : 'bg-[#FFFFFF]/[0.96] border-[#181A1F]/12 text-[#525864]'
          }`}
        >
          {selfMuted ? 'Muted' : 'Mute'}
        </button>

        <button
          type="button"
          onClick={onOpenVoiceSettings}
          aria-label="Voice & Audio Settings"
          className="min-h-[34px] px-2 py-1 bg-[#FFFFFF]/[0.96] border border-[#181A1F]/12 text-[#525864] rounded-lg shadow-sm hover:text-[#181A1F] cursor-pointer"
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
      </div>

      {activeSpeakers.length > 0 && (
        <div className="px-2.5 py-1 rounded-lg bg-[#FFFFFF]/[0.95] border border-[#9D7CF4]/45 text-[11px] text-[#6242BA] font-medium">
          Speaking: {activeSpeakers.map((s) => s.loadout.displayName).join(', ')}
        </div>
      )}

      {/* Collapsible Chat Interface (VIEW 22: Room / Nearby / Private DM switch) */}
      <div className="bg-[#FFFFFF]/[0.96] border border-[#181A1F]/12 rounded-xl shadow-md overflow-hidden">
        <button
          type="button"
          onClick={onToggleChat}
          className="w-full px-3 py-2 flex items-center justify-between text-xs font-semibold text-[#181A1F] border-b border-[#181A1F]/8 cursor-pointer"
        >
          <span className="truncate">Chat · {roomTitle}</span>
          <span className="flex items-center gap-1 text-[11px] font-mono text-[#68707D] shrink-0">
            C {chatOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </span>
        </button>

        {chatOpen && (
          <div className="p-2.5 space-y-2">
            {/* Channel Tabs: Room / Nearby / Private */}
            <div className="flex items-center justify-between gap-1 bg-[#FAFAF7] p-0.5 rounded-lg text-[11px]">
              <button
                type="button"
                onClick={() => setChannel('room')}
                className={`flex-1 py-1 rounded-md font-medium cursor-pointer ${
                  channel === 'room' ? 'bg-[#FFFFFF] shadow-xs text-[#181A1F]' : 'text-[#68707D]'
                }`}
              >
                Room
              </button>
              <button
                type="button"
                onClick={() => setChannel('nearby')}
                className={`flex-1 py-1 rounded-md font-medium cursor-pointer ${
                  channel === 'nearby' ? 'bg-[#FFFFFF] shadow-xs text-[#181A1F]' : 'text-[#68707D]'
                }`}
              >
                Nearby
              </button>
              <button
                type="button"
                onClick={onOpenPrivateMessaging}
                className="flex-1 py-1 rounded-md font-medium text-[#6242BA] hover:bg-[#FFFFFF] cursor-pointer"
              >
                Private DM
              </button>
            </div>

            <div
              ref={scrollRef}
              className="max-h-32 [@media(max-height:520px)]:max-h-16 overflow-y-auto arch-scroll space-y-1 pr-1"
            >
              {filteredMessages.length === 0 ? (
                <p className="text-[11px] text-[#68707D] py-2">
                  No {channel} messages yet. Say hello!
                </p>
              ) : (
                filteredMessages.slice(-25).map((m) => (
                  <div key={m.id} className="text-[11px] leading-snug">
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
        )}
      </div>
    </div>
  );
};
