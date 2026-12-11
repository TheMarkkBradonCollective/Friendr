import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { FriendrLogo } from './FriendrLogo';
import LOADING_ARTWORK_URL from '../assets/images/friendr_loading_promenade_1796982825055.jpg';

interface GameLoadingScreenProps {
  username: string;
  assignedLoftId: string | null;
  onComplete: () => void;
}

const STAGES = [
  'Verifying account & session permissions...',
  'Connecting to multi-client Promenade room sync...',
  'Loading residential floors (L3+), elevators & brick exterior...',
];

export const GameLoadingScreen: React.FC<GameLoadingScreenProps> = ({
  username,
  assignedLoftId,
  onComplete,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [progress, setProgress] = useState(18);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const t1 = window.setTimeout(() => {
      setStepIdx(1);
      setProgress(58);
    }, 450);
    const t2 = window.setTimeout(() => {
      setStepIdx(2);
      setProgress(92);
    }, 950);
    const t3 = window.setTimeout(() => {
      setProgress(100);
      onComplete();
    }, 1450);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [onComplete]);

  return (
    <div className="min-h-screen bg-[#FFFFFF] flex flex-col items-center justify-center p-5 sm:p-8">
      <div className="w-full max-w-2xl bg-[#FFFFFF] border border-[#181A1F]/12 rounded-2xl overflow-hidden shadow-lg">
        <div className="relative h-56 sm:h-72 bg-[#F4F3EE]">
          {!imgFailed ? (
            <img
              src={LOADING_ARTWORK_URL}
              alt="The Promenade lobby interior with sunlit arched windows and brick columns"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#FDF1F5] via-[#FFFFFF] to-[#E5F4FC]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent flex flex-col justify-between p-6">
            <div className="bg-[#FFFFFF]/[0.95] self-start px-3.5 py-2 rounded-xl">
              <FriendrLogo size="md" />
            </div>
            <div className="text-white">
              <p className="text-xs font-mono text-[#7ED0F5]">Entering The Promenade</p>
              <h1 className="font-display text-xl sm:text-2xl font-bold">
                Welcome back, {username}
              </h1>
              {assignedLoftId && (
                <p className="text-xs text-white/85 mt-0.5">
                  Assigned Residential Loft: {assignedLoftId}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#181A1F]">Connection Status: Ready</span>
            <span className="font-mono font-semibold text-[#6242BA] tabular-nums">
              {progress}%
            </span>
          </div>

          <div className="w-full h-2 bg-[#F4F4EF] rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#F28FB1] via-[#9D7CF4] to-[#7ED0F5] transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="space-y-2 pt-1">
            {STAGES.map((label, idx) => {
              const done = idx < stepIdx || progress === 100;
              const active = idx === stepIdx && progress < 100;
              return (
                <div key={label} className="flex items-center gap-2.5 text-xs">
                  {done ? (
                    <CheckCircle2 className="w-4 h-4 text-[#2BA866] shrink-0" />
                  ) : active ? (
                    <Loader2 className="w-4 h-4 text-[#9D7CF4] animate-spin shrink-0" />
                  ) : (
                    <span className="w-4 h-4 rounded-full border border-[#181A1F]/20 shrink-0" />
                  )}
                  <span className={done || active ? 'text-[#181A1F] font-medium' : 'text-[#68707D]'}>
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
