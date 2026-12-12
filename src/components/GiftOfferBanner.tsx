import React from 'react';
import { Check, Gift, X } from 'lucide-react';
import { PendingGiftOffer } from '../data/friendrTypes';

interface GiftOfferBannerProps {
  offers: PendingGiftOffer[];
  onRespond: (offerId: string, accept: boolean) => void;
}

export const GiftOfferBanner: React.FC<GiftOfferBannerProps> = ({ offers, onRespond }) => {
  if (offers.length === 0) return null;
  const offer = offers[0];

  return (
    <div
      role="dialog"
      aria-label="Incoming Item Offer"
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed top-[72px] left-1/2 -translate-x-1/2 z-40 w-[min(340px,calc(100vw-24px))] bg-[#FFFFFF]/[0.98] border border-[#F28FB1]/55 rounded-2xl shadow-xl p-3 flex flex-col gap-2.5 pointer-events-auto"
    >
      <div className="flex items-start gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-[#FCE8EF] text-[#B63D69] flex items-center justify-center shrink-0">
          <Gift className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-[#181A1F]">
            {offer.fromName} offers you {offer.itemName}
          </p>
          <p className="text-[11px] text-[#68707D] mt-0.5">
            The item stays with {offer.fromName} until you accept.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onRespond(offer.id, true)}
          className="flex-1 min-h-[36px] px-3 py-1.5 rounded-xl bg-[#181A1F] hover:bg-[#2B303A] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Check className="w-3.5 h-3.5 text-[#6EE7B7]" />
          <span>Accept</span>
        </button>
        <button
          type="button"
          onClick={() => onRespond(offer.id, false)}
          className="flex-1 min-h-[36px] px-3 py-1.5 rounded-xl bg-[#FAFAF7] hover:bg-[#F1EFEA] border border-[#181A1F]/12 text-[#525864] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          <span>Refuse</span>
        </button>
      </div>
    </div>
  );
};
