import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { getGifPreset, isSafeMediaUrl } from '../utils/discordCosmetics';

interface GifMessageCardProps {
  gifId?: string;
  mediaUrl?: string;
}

export function GifMessageCard({ gifId, mediaUrl }: GifMessageCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const preset = getGifPreset(gifId);

  if (preset) {
    return (
      <div
        className={`mt-1.5 relative w-56 h-32 rounded-xl bg-gradient-to-br ${preset.bgClass} border border-white/10 flex flex-col items-center justify-center text-white overflow-hidden shadow-md`}
      >
        <span className="absolute top-2 right-2 text-[10px] font-mono font-bold bg-black/45 px-1.5 py-0.5 rounded">
          GIF
        </span>
        <span className={`text-4xl ${preset.animationClass}`}>{preset.emoji}</span>
        <span className="text-xs font-bold tracking-wide mt-1.5 drop-shadow">
          {preset.caption}
        </span>
      </div>
    );
  }

  if (isSafeMediaUrl(mediaUrl)) {
    if (imgFailed) {
      return (
        <div className="mt-1.5 w-64 h-32 rounded-xl bg-[#2B2D31] border border-[#1F2023] flex flex-col items-center justify-center gap-1.5 text-xs text-[#949BA4]">
          <ImageOff className="w-5 h-5" />
          <span>Media yüklənə bilmədi</span>
        </div>
      );
    }

    return (
      <div className="mt-1.5 relative inline-block max-w-xs sm:max-w-sm rounded-xl overflow-hidden border border-[#1F2023] bg-[#1E1F22]">
        <img
          src={mediaUrl}
          alt="Paylaşılan GIF"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="max-h-60 w-auto object-contain"
        />
      </div>
    );
  }

  return null;
}
