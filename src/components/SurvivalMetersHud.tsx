import React from 'react';
import { Droplets, Utensils, Wine } from 'lucide-react';
import { SurvivalMeters } from '../data/friendrTypes';

interface SurvivalMetersHudProps {
  meters: SurvivalMeters;
}

export function hasAnyVisibleSurvivalMeter(meters: SurvivalMeters): boolean {
  return meters.hunger < 50 || meters.thirst < 50 || meters.intox > 0;
}

export const SurvivalMetersHud: React.FC<SurvivalMetersHudProps> = ({ meters }) => {
  const showHunger = meters.hunger < 50;
  const showThirst = meters.thirst < 50;
  const showIntox = meters.intox > 0;

  const hungerPct = Math.max(0, Math.min(100, Math.round(meters.hunger)));
  const thirstPct = Math.max(0, Math.min(100, Math.round(meters.thirst)));
  const intoxPct = Math.max(0, Math.min(100, Math.round(meters.intox)));

  const edgeBlurStrength =
    meters.intox >= 70 ? Math.min(1, (meters.intox - 65) / 35) : 0;

  return (
    <>
      {/* PDF Section 21: At 70+ intox, screen blurs at the edges (never blocks UI/doors/chat) */}
      {edgeBlurStrength > 0 && (
        <div
          aria-hidden="true"
          style={{
            backdropFilter: `blur(${(edgeBlurStrength * 5.5).toFixed(1)}px)`,
            WebkitBackdropFilter: `blur(${(edgeBlurStrength * 5.5).toFixed(1)}px)`,
            maskImage:
              'radial-gradient(circle at center, transparent 52%, rgba(0,0,0,0.88) 100%)',
            WebkitMaskImage:
              'radial-gradient(circle at center, transparent 52%, rgba(0,0,0,0.88) 100%)',
          }}
          className="pointer-events-none fixed inset-0 z-15 transition-opacity duration-500"
        />
      )}

      {/* PDF Section 21: Three small bars above inventory slots; Hunger/Thirst < 50, Intox > 0 */}
      {(showHunger || showThirst || showIntox) && (
        <div
          role="status"
          aria-label="Player Status Bars"
          className="pointer-events-none fixed bottom-[70px] left-1/2 -translate-x-1/2 z-25 flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#FFFFFF]/[0.94] border border-[#181A1F]/12 shadow-sm"
        >
          {showHunger && (
            <div
              className={`flex items-center gap-1.5 ${
                hungerPct === 0 ? 'animate-pulse' : ''
              }`}
            >
              <Utensils
                className={`w-3 h-3 shrink-0 ${
                  hungerPct === 0
                    ? 'text-[#D6455D]'
                    : hungerPct < 25
                      ? 'text-[#D97724]'
                      : 'text-[#B47228]'
                }`}
              />
              <div className="w-16 sm:w-20 h-1.5 rounded-full bg-[#181A1F]/10 overflow-hidden">
                <div
                  style={{ width: `${Math.max(4, hungerPct)}%` }}
                  className={`h-full rounded-full transition-[width] duration-300 ${
                    hungerPct === 0
                      ? 'bg-[#D6455D]'
                      : hungerPct < 25
                        ? 'bg-[#E68A3E]'
                        : 'bg-[#E2A856]'
                  }`}
                />
              </div>
              <span className="font-mono text-[10px] font-semibold text-[#525864] tabular-nums">
                {hungerPct}
              </span>
            </div>
          )}

          {showThirst && (
            <div
              className={`flex items-center gap-1.5 ${
                thirstPct === 0 ? 'animate-pulse' : ''
              }`}
            >
              <Droplets
                className={`w-3 h-3 shrink-0 ${
                  thirstPct === 0
                    ? 'text-[#D6455D]'
                    : thirstPct < 25
                      ? 'text-[#267AA8]'
                      : 'text-[#3B9BD1]'
                }`}
              />
              <div className="w-16 sm:w-20 h-1.5 rounded-full bg-[#181A1F]/10 overflow-hidden">
                <div
                  style={{ width: `${Math.max(4, thirstPct)}%` }}
                  className={`h-full rounded-full transition-[width] duration-300 ${
                    thirstPct === 0 ? 'bg-[#D6455D]' : 'bg-[#64BCEB]'
                  }`}
                />
              </div>
              <span className="font-mono text-[10px] font-semibold text-[#525864] tabular-nums">
                {thirstPct}
              </span>
            </div>
          )}

          {showIntox && (
            <div className="flex items-center gap-1.5">
              <Wine
                className={`w-3 h-3 shrink-0 ${
                  intoxPct >= 70 ? 'text-[#B63D69]' : 'text-[#845EC2]'
                }`}
              />
              <div className="w-16 sm:w-20 h-1.5 rounded-full bg-[#181A1F]/10 overflow-hidden">
                <div
                  style={{ width: `${Math.max(4, intoxPct)}%` }}
                  className={`h-full rounded-full transition-[width] duration-300 ${
                    intoxPct >= 70 ? 'bg-[#D95B8A]' : 'bg-[#9D7CF4]'
                  }`}
                />
              </div>
              <span className="font-mono text-[10px] font-semibold text-[#6242BA] tabular-nums">
                {intoxPct}
              </span>
            </div>
          )}
        </div>
      )}
    </>
  );
};
