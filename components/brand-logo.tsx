import Image from 'next/image';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
}

const SIZE_STYLES = {
  sm: {
    frame: 'w-7 h-7',
    text: 'text-[20px] tracking-[0.16em]',
  },
  md: {
    frame: 'w-8 h-8 md:w-9 md:h-9',
    text: 'text-[21px] md:text-[24px] tracking-[0.16em]',
  },
  lg: {
    frame: 'w-10 h-10',
    text: 'text-[26px] tracking-[0.16em]',
  },
};

export function BrandLogo({ size = 'md', showText = true }: BrandLogoProps) {
  const s = SIZE_STYLES[size];

  return (
    <span className="inline-flex items-center gap-2.5 shrink-0 whitespace-nowrap">
      <span
        className={`relative ${s.frame} rounded-full overflow-hidden border border-light-outline-variant shadow-sm shrink-0 bg-[#2D3E28]`}
      >
        <Image
          src="/images/brand_logo.jpg"
          alt="VERDÉA emblem"
          fill
          sizes="40px"
          priority
          className="object-cover scale-[1.08]"
        />
      </span>
      {showText && (
        <span
          className={`font-display ${s.text} leading-none font-semibold text-light-on-surface`}
        >
          VERDÉA
        </span>
      )}
    </span>
  );
}
