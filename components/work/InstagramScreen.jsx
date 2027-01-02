import Image from 'next/image';
import { AtSign, BellDot, ChevronLeft, Clapperboard, Grid3x3, Home, MoreHorizontal, Search, SquarePlus, UserSquare2 } from 'lucide-react';

// Everything is sized in `cqw` (1cqw = 1% of the screen width), so the screen
// looks the same in a small phone and a large one. Avoid the `grid` class here:
// AutoReveal would animate its children.
const icon = 'h-[6.4cqw] w-[6.4cqw]';

function StatusBar({ time }) {
  return (
    <div className="relative flex h-[12cqw] shrink-0 items-center justify-between px-[6cqw] text-[3.9cqw] font-semibold">
      <span className="flex items-center gap-[1.5cqw]">
        {time}
        <BellDot className="h-[3.6cqw] w-[3.6cqw]" />
      </span>
      <span className="absolute left-1/2 top-[2.2cqw] h-[7.6cqw] w-[28cqw] -translate-x-1/2 rounded-full bg-[#121214]" />
      <span className="flex items-center gap-[1.4cqw]">
        {/* signal */}
        <svg viewBox="0 0 18 12" className="w-[4.6cqw]" fill="currentColor">
          <rect x="0" y="8" width="3" height="4" rx="1" />
          <rect x="5" y="5" width="3" height="7" rx="1" />
          <rect x="10" y="2.5" width="3" height="9.5" rx="1" />
          <rect x="15" y="0" width="3" height="12" rx="1" />
        </svg>
        {/* wifi */}
        <svg viewBox="0 0 16 12" className="w-[4.2cqw]" fill="currentColor">
          <path d="M8 12 5.6 9.3a3.4 3.4 0 0 1 4.8 0L8 12Zm-4.2-4.6L2.1 5.6a8.4 8.4 0 0 1 11.8 0l-1.7 1.8a6 6 0 0 0-8.4 0ZM.4 3.8-0 3.4a11.4 11.4 0 0 1 16 0l-1.6 1.7a9.2 9.2 0 0 0-13-.1Z" />
        </svg>
        {/* battery */}
        <svg viewBox="0 0 26 12" className="w-[6.6cqw]">
          <rect x="0.5" y="0.5" width="22" height="11" rx="3" fill="none" stroke="currentColor" opacity="0.45" />
          <rect x="2" y="2" width="16" height="8" rx="1.8" fill="currentColor" />
          <rect x="24" y="4" width="2" height="4" rx="1" fill="currentColor" opacity="0.45" />
        </svg>
      </span>
    </div>
  );
}

export default function InstagramScreen({ profile }) {
  const { handle, name, time, avatar, posts, stats, bio, highlights, reels = true, shortFeed = false } = profile;

  return (
    <div className="h-full w-full [container-type:inline-size]">
      <div className="flex h-full flex-col bg-black text-left leading-tight text-white">
        <StatusBar time={time} />

        <div className="flex h-[11cqw] shrink-0 items-center gap-[3cqw] px-[3cqw]">
          <ChevronLeft className="h-[7cqw] w-[7cqw]" />
          <span className={`min-w-0 flex-1 truncate font-bold ${handle.length > 24 ? 'text-[4cqw]' : 'text-[4.8cqw]'}`}>{handle}</span>
          <AtSign className={icon} />
          <MoreHorizontal className={icon} />
        </div>

        <div className="flex shrink-0 items-center gap-[4cqw] px-[4cqw] pt-[1.5cqw]">
          <span className="rounded-full bg-gradient-to-tr from-amber-400 via-rose-500 to-fuchsia-600 p-[0.8cqw]">
            <span className="relative block h-[21cqw] w-[21cqw] overflow-hidden rounded-full border-[0.8cqw] border-black bg-white">
              <Image src={avatar} alt="" fill sizes="96px" className="object-cover" />
            </span>
          </span>
          <div className="flex flex-1 justify-around">
            {Object.entries(stats).map(([label, value]) => (
              <span key={label} className="flex flex-col">
                <span className="text-[4.8cqw] font-bold">{value}</span>
                <span className="text-[3.6cqw]">{label}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="shrink-0 px-[4cqw] pt-[2.5cqw] text-[3.6cqw] leading-[1.4]">
          <span className="block font-bold">{name}</span>
          {bio.map((line) => (
            <span key={line} className="block truncate">{line}</span>
          ))}
        </div>

        <div className="flex shrink-0 gap-[2cqw] px-[4cqw] pt-[3cqw] text-center text-[3.8cqw] font-semibold">
          <span className="flex-1 rounded-[2cqw] bg-[#0095f6] py-[2cqw]">Follow</span>
          <span className="flex-1 rounded-[2cqw] bg-[#262626] py-[2cqw]">Message</span>
        </div>

        {highlights.length > 0 && (
          <div className="flex shrink-0 gap-[5cqw] px-[4cqw] pt-[3.5cqw]">
            {highlights.map(({ label, image }) => (
              <span key={label} className="flex w-[16cqw] flex-col items-center gap-[1cqw]">
                <span className="rounded-full border border-[#3a3a3c] p-[0.7cqw]">
                  <span className="relative block h-[13cqw] w-[13cqw] overflow-hidden rounded-full">
                    <Image src={image} alt="" fill sizes="56px" className="object-cover" />
                  </span>
                </span>
                <span className="text-[3cqw]">{label}</span>
              </span>
            ))}
          </div>
        )}

        <div className="mt-[3cqw] flex shrink-0 justify-around border-b border-[#262626] text-[#8e8e8e]">
          <span className="border-b-2 border-white px-[8cqw] pb-[2cqw] text-white"><Grid3x3 className={icon} /></span>
          {reels && <span className="px-[8cqw] pb-[2cqw]"><Clapperboard className={icon} /></span>}
          <span className="px-[8cqw] pb-[2cqw]"><UserSquare2 className={icon} /></span>
        </div>

        <div className="relative min-h-0 flex-1">
          <Image src={posts} alt="" fill quality={90} sizes="(min-width: 768px) 280px, 50vw" className={shortFeed ? 'object-contain object-top' : 'object-cover object-top'} />
        </div>

        <div className="shrink-0 border-t border-[#1f1f1f] pt-[3cqw]">
          <div className="flex items-center justify-around">
            <Home className="h-[7cqw] w-[7cqw]" fill="currentColor" />
            <Search className="h-[7cqw] w-[7cqw]" />
            <SquarePlus className="h-[7cqw] w-[7cqw]" />
            <Clapperboard className="h-[7cqw] w-[7cqw]" />
            <span className="relative h-[7cqw] w-[7cqw] overflow-hidden rounded-full bg-white">
              <Image src={avatar} alt="" fill sizes="28px" className="object-cover" />
            </span>
          </div>
          <div className="mx-auto mb-[1.8cqw] mt-[3cqw] h-[1.2cqw] w-[34cqw] rounded-full bg-white" />
        </div>
      </div>
    </div>
  );
}
