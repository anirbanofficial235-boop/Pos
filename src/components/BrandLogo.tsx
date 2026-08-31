import React from 'react';

interface BrandLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showText?: boolean;
  variant?: 'light' | 'gold';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  className = '',
  showText = false,
  variant = 'light'
}) => {
  const sizeMap = {
    xs: 'w-7 h-7',
    sm: 'w-9 h-9',
    md: 'w-12 h-12',
    lg: 'w-16 h-16',
    xl: 'w-24 h-24'
  };

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <div className={`${sizeMap[size]} rounded-2xl overflow-hidden shadow-sm border border-amber-900/10 bg-amber-50/60 p-0.5 flex items-center justify-center shrink-0`}>
        <img
          src="/logo.png"
          alt="The Addabaj Cafe"
          className="w-full h-full object-contain rounded-xl"
          referrerPolicy="no-referrer"
          onError={(e) => {
            // Fallback to stylized monogram if image doesn't load
            (e.target as HTMLElement).style.display = 'none';
          }}
        />
      </div>

      {showText && (
        <div className="flex flex-col text-left">
          <span className="font-brand font-bold text-stone-900 tracking-wider text-sm leading-tight uppercase">
            The Addabaj
          </span>
          <span className="text-[10px] tracking-widest text-amber-800 font-semibold uppercase">
            Cafe & Lounge
          </span>
        </div>
      )}
    </div>
  );
};
