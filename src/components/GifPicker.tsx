import { FormEvent, useMemo, useState } from 'react';
import { Image, Search, Send, X } from 'lucide-react';
import { ANIMATED_GIFS, type GifPreset, isSafeMediaUrl } from '../utils/discordCosmetics';

interface GifPickerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectGif: (gifId: string) => void;
  onSelectMediaUrl: (url: string) => void;
}

const CATEGORIES: GifPreset['category'][] = [
  'Hamısı',
  'Salam',
  'Gülüş',
  'Reaksiya',
  'Kod & Oyun',
];

export function GifPicker({
  isOpen,
  onClose,
  onSelectGif,
  onSelectMediaUrl,
}: GifPickerProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<GifPreset['category']>('Hamısı');
  const [customUrl, setCustomUrl] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);

  const filteredGifs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ANIMATED_GIFS.filter((g) => {
      const catOk = category === 'Hamısı' || g.category === category;
      const queryOk =
        !q ||
        g.title.toLowerCase().includes(q) ||
        g.caption.toLowerCase().includes(q);
      return catOk && queryOk;
    });
  }, [query, category]);

  if (!isOpen) return null;

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = customUrl.trim();
    if (!isSafeMediaUrl(cleaned) || cleaned.length > 512) {
      setUrlError('Zəhmət olmasa düzgün https:// GIF və ya şəkil linki daxil edin.');
      return;
    }
    setUrlError(null);
    setCustomUrl('');
    onSelectMediaUrl(cleaned);
    onClose();
  };

  return (
    <div className="absolute bottom-16 right-4 sm:right-6 w-[340px] sm:w-[400px] bg-[#2B2D31] border border-[#1F2023] rounded-xl shadow-2xl overflow-hidden z-30">
      <div className="px-3.5 py-2.5 border-b border-[#1F2023] flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-white">GIF & Stikerlər</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Bağla"
          className="p-1 text-[#B5BAC1] hover:text-white rounded cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="p-3 space-y-2.5">
        {/* Search */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#949BA4] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="GIF axtar..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#1E1F22] text-white placeholder-[#949BA4] rounded-md border border-[#1F2023] focus:outline-none focus:border-[#5865F2]"
          />
        </div>

        {/* Categories */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                category === cat
                  ? 'bg-[#5865F2] text-white'
                  : 'bg-[#1E1F22] text-[#B5BAC1] hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Animated GIF Grid */}
        <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-0.5">
          {filteredGifs.map((gif) => (
            <button
              key={gif.id}
              type="button"
              onClick={() => {
                onSelectGif(gif.id);
                onClose();
              }}
              className={`relative h-20 rounded-lg bg-gradient-to-br ${gif.bgClass} p-2.5 flex flex-col items-center justify-center text-white overflow-hidden hover:ring-2 hover:ring-white/80 transition-all cursor-pointer`}
            >
              <span className="absolute top-1.5 right-1.5 text-[9px] font-mono font-bold bg-black/40 px-1 py-0.5 rounded">
                GIF
              </span>
              <span className={`text-2xl ${gif.animationClass}`}>{gif.emoji}</span>
              <span className="text-[11px] font-bold tracking-tight mt-0.5 drop-shadow">
                {gif.caption}
              </span>
            </button>
          ))}
        </div>

        {/* Custom GIF / Image URL */}
        <form onSubmit={handleCustomSubmit} className="pt-2 border-t border-[#1F2023] space-y-1.5">
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <Image className="w-3.5 h-3.5 text-[#949BA4] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="url"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder="Xüsusi GIF / Şəkil linki (https://...)"
                className="w-full pl-8 pr-2.5 py-1.5 text-[11px] font-mono bg-[#1E1F22] text-white placeholder-[#949BA4] rounded-md border border-[#1F2023] focus:outline-none focus:border-[#5865F2]"
              />
            </div>
            <button
              type="submit"
              disabled={!customUrl.trim()}
              aria-label="Link göndər"
              className="p-1.5 bg-[#5865F2] hover:bg-[#4752C4] disabled:opacity-40 text-white rounded-md cursor-pointer shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
          {urlError && <p className="text-[11px] text-[#FCA5A5]">{urlError}</p>}
        </form>
      </div>
    </div>
  );
}
