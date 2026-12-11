import React from 'react';

interface FriendrLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

export const FriendrLogo: React.FC<FriendrLogoProps> = ({
  size = 'md',
  showWordmark = true,
}) => {
  const circleSize =
    size === 'sm' ? 'w-3.5 h-3.5' : size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';
  const overlap = size === 'sm' ? '-ml-1.5' : size === 'lg' ? '-ml-2' : '-ml-1.5';
  const textSize =
    size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-xl' : 'text-base';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <span className="inline-flex items-center" aria-hidden="true">
        <span className={`${circleSize} rounded-full bg-[#F28FB1]`} />
        <span className={`${circleSize} ${overlap} rounded-full bg-[#7ED0F5]/90`} />
      </span>
      {showWordmark && (
        <span className={`font-display font-bold tracking-tight text-[#181A1F] ${textSize}`}>
          Friendr
        </span>
      )}
    </span>
  );
};
