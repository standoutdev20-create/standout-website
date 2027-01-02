import Image from 'next/image';
import { cx } from '@/components/site/ui';

/**
 * Smartphone frame around a screen capture. Set the width with `className`.
 * `statusBar` adds a notch strip for captures that don't include their own.
 */
export default function Phone({ src, alt, className, statusBar = false, priority = false, children }) {
  return (
    <div
      className={cx(
        'relative aspect-[9/19] rounded-[14%/6.6%] bg-gradient-to-b from-slate-600 via-slate-900 to-slate-700 p-[3px] shadow-[0_40px_80px_-20px_rgba(0,0,0,0.65)]',
        className
      )}
    >
      <div className="h-full w-full rounded-[13.5%/6.4%] bg-black p-[6px]">
        <div className="flex h-full w-full flex-col overflow-hidden rounded-[11%/5.2%] bg-black">
          {statusBar && (
            <div className="flex h-[5.5%] shrink-0 items-center justify-center">
              <span className="h-[55%] w-[32%] rounded-full bg-[#1c1c1e]" />
            </div>
          )}
          <div className="relative min-h-0 flex-1">
            {children ?? (
              <Image src={src} alt={alt} fill quality={90} priority={priority} sizes="(min-width: 768px) 280px, 50vw" className="object-cover object-top" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
