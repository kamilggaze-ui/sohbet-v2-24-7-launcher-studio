import {
  getBannerPreset,
  isSafeMediaUrl,
  parseCustomBannerId,
} from '../utils/discordCosmetics';

interface BannerDisplayProps {
  bannerId?: string;
  bannerUrl?: string;
  alt: string;
  className?: string;
}

const SNOWFLAKES = [
  { left: '4%', delay: '0s', duration: '4.0s', size: 3.5, crystal: true },
  { left: '10%', delay: '1.1s', duration: '5.1s', size: 4, crystal: false },
  { left: '16%', delay: '0.5s', duration: '3.7s', size: 8, crystal: true },
  { left: '22%', delay: '2.2s', duration: '4.6s', size: 3.5, crystal: false },
  { left: '29%', delay: '0.8s', duration: '4.3s', size: 9, crystal: true },
  { left: '36%', delay: '1.7s', duration: '5.2s', size: 4, crystal: false },
  { left: '43%', delay: '0.3s', duration: '3.9s', size: 3, crystal: false },
  { left: '50%', delay: '2.5s', duration: '4.7s', size: 8, crystal: true },
  { left: '57%', delay: '1.4s', duration: '3.8s', size: 3.5, crystal: false },
  { left: '64%', delay: '0.2s', duration: '4.9s', size: 4, crystal: false },
  { left: '71%', delay: '1.9s', duration: '4.2s', size: 9, crystal: true },
  { left: '78%', delay: '0.9s', duration: '3.6s', size: 3, crystal: false },
  { left: '85%', delay: '2.7s', duration: '4.8s', size: 8, crystal: true },
  { left: '92%', delay: '1.3s', duration: '4.1s', size: 4, crystal: false },
  { left: '96%', delay: '0.6s', duration: '4.4s', size: 3, crystal: false },
];

function NewYearSceneOverlay({
  scene,
}: {
  scene: 'ny-snow' | 'ny-fireworks' | 'ny-gold';
}) {
  if (scene === 'ny-snow') {
    return (
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Soft aurora & icy frost glow */}
        <div
          className="absolute -top-8 left-1/4 w-56 h-28 rounded-full blur-2xl opacity-55"
          style={{ background: 'radial-gradient(circle, #7DD3FC, transparent 70%)' }}
        />

        {/* Crescent Moon, Stars, Snowy Pine Forest & Fluffy Snow Drift */}
        <svg viewBox="0 0 360 112" preserveAspectRatio="none" className="w-full h-full">
          <circle cx="305" cy="24" r="11" fill="#FEF08A" opacity="0.92" />
          <circle cx="310" cy="21" r="9.5" fill="#0B1933" />

          <circle cx="42" cy="18" r="1.5" fill="#E0F2FE" className="animate-star-twinkle" />
          <circle
            cx="98"
            cy="26"
            r="1.8"
            fill="#FDE68A"
            className="animate-star-twinkle"
            style={{ animationDelay: '0.6s' }}
          />
          <circle
            cx="166"
            cy="14"
            r="1.4"
            fill="#FFFFFF"
            className="animate-star-twinkle"
            style={{ animationDelay: '1.1s' }}
          />
          <circle
            cx="238"
            cy="22"
            r="1.7"
            fill="#BAE6FD"
            className="animate-star-twinkle"
            style={{ animationDelay: '0.4s' }}
          />

          {/* Snowy Pine Forest Silhouette */}
          <path
            d="M0 112 L0 92 L18 68 L30 84 L46 56 L62 86 L76 70 L92 92 L112 94 L132 64 L148 90 L166 74 L184 94 L216 92 L234 62 L252 90 L268 72 L286 92 L308 58 L326 86 L342 70 L360 90 L360 112 Z"
            fill="#071224"
            opacity="0.92"
          />
          {/* White Snow Caps on Pine Tips */}
          <path
            d="M46 56 L51 66 L41 66 Z M132 64 L137 73 L127 73 Z M234 62 L239 71 L229 71 Z M308 58 L313 67 L303 67 Z"
            fill="#F0F9FF"
            opacity="0.88"
          />
          {/* Fluffy Snow Drift Ground */}
          <path
            d="M0 98 Q48 88 96 96 T192 94 T288 96 T360 94 L360 112 L0 112 Z"
            fill="#E0F2FE"
            opacity="0.48"
          />
          <path
            d="M0 103 Q60 95 120 103 T240 101 T360 103 L360 112 L0 112 Z"
            fill="#FFFFFF"
            opacity="0.72"
          />
          {/* Warm festive tree lights */}
          <circle cx="46" cy="74" r="1.6" fill="#FACC15" className="animate-star-twinkle" />
          <circle
            cx="132"
            cy="82"
            r="1.6"
            fill="#F87171"
            className="animate-star-twinkle"
            style={{ animationDelay: '0.7s' }}
          />
          <circle
            cx="234"
            cy="80"
            r="1.6"
            fill="#38BDF8"
            className="animate-star-twinkle"
            style={{ animationDelay: '1.3s' }}
          />
          <circle
            cx="308"
            cy="78"
            r="1.8"
            fill="#FACC15"
            className="animate-star-twinkle"
            style={{ animationDelay: '0.4s' }}
          />
        </svg>

        {/* Falling Snow Particles + Snowflake Crystals */}
        {SNOWFLAKES.map((flake, idx) =>
          flake.crystal ? (
            <svg
              key={idx}
              viewBox="0 0 24 24"
              className="absolute top-0 text-white animate-snow-fall"
              style={{
                left: flake.left,
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                animationDelay: flake.delay,
                animationDuration: flake.duration,
                filter: 'drop-shadow(0 0 4px rgba(186,230,253,0.9))',
              }}
            >
              <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <line x1="12" y1="2" x2="12" y2="22" />
                <line x1="3.3" y1="7" x2="20.7" y2="17" />
                <line x1="20.7" y1="7" x2="3.3" y2="17" />
              </g>
            </svg>
          ) : (
            <span
              key={idx}
              className="absolute top-0 rounded-full bg-white animate-snow-fall"
              style={{
                left: flake.left,
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                animationDelay: flake.delay,
                animationDuration: flake.duration,
                boxShadow: '0 0 6px rgba(255,255,255,0.9)',
              }}
            />
          ),
        )}
      </div>
    );
  }

  if (scene === 'ny-fireworks') {
    return (
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
        <svg viewBox="0 0 360 112" preserveAspectRatio="none" className="w-full h-full">
          {/* Firework 1 (Gold) */}
          <g transform="translate(88, 38)" className="animate-firework-burst">
            <circle cx="0" cy="0" r="2.2" fill="#FEF08A" />
            <g stroke="#FACC15" strokeWidth="1.5" strokeLinecap="round">
              <line x1="0" y1="-6" x2="0" y2="-18" />
              <line x1="0" y1="6" x2="0" y2="18" />
              <line x1="-6" y1="0" x2="-18" y2="0" />
              <line x1="6" y1="0" x2="18" y2="0" />
              <line x1="-4" y1="-4" x2="-13" y2="-13" />
              <line x1="4" y1="4" x2="13" y2="13" />
              <line x1="-4" y1="4" x2="-13" y2="13" />
              <line x1="4" y1="-4" x2="13" y2="-13" />
            </g>
          </g>

          {/* Firework 2 (Cyan) */}
          <g
            transform="translate(270, 34)"
            className="animate-firework-burst"
            style={{ animationDelay: '0.9s' }}
          >
            <circle cx="0" cy="0" r="2.2" fill="#E0F2FE" />
            <g stroke="#38BDF8" strokeWidth="1.5" strokeLinecap="round">
              <line x1="0" y1="-5" x2="0" y2="-16" />
              <line x1="0" y1="5" x2="0" y2="16" />
              <line x1="-5" y1="0" x2="-16" y2="0" />
              <line x1="5" y1="0" x2="16" y2="0" />
              <line x1="-4" y1="-4" x2="-12" y2="-12" />
              <line x1="4" y1="4" x2="12" y2="12" />
              <line x1="-4" y1="4" x2="-12" y2="12" />
              <line x1="4" y1="-4" x2="12" y2="-12" />
            </g>
          </g>

          {/* Firework 3 (Rose) */}
          <g
            transform="translate(184, 52)"
            className="animate-firework-burst"
            style={{ animationDelay: '1.6s' }}
          >
            <circle cx="0" cy="0" r="2" fill="#FCE7F3" />
            <g stroke="#F472B6" strokeWidth="1.4" strokeLinecap="round">
              <line x1="0" y1="-4" x2="0" y2="-13" />
              <line x1="0" y1="4" x2="0" y2="13" />
              <line x1="-4" y1="0" x2="-13" y2="0" />
              <line x1="4" y1="0" x2="13" y2="0" />
              <line x1="-3" y1="-3" x2="-10" y2="-10" />
              <line x1="3" y1="3" x2="10" y2="10" />
              <line x1="-3" y1="3" x2="-10" y2="10" />
              <line x1="3" y1="-3" x2="10" y2="-10" />
            </g>
          </g>

          {/* Sparkles */}
          <circle cx="32" cy="24" r="1.4" fill="#FDE047" className="animate-star-twinkle" />
          <circle
            cx="142"
            cy="22"
            r="1.6"
            fill="#F9A8D4"
            className="animate-star-twinkle"
            style={{ animationDelay: '0.5s' }}
          />
          <circle
            cx="222"
            cy="18"
            r="1.5"
            fill="#7DD3FC"
            className="animate-star-twinkle"
            style={{ animationDelay: '1.2s' }}
          />
          <circle
            cx="326"
            cy="56"
            r="1.6"
            fill="#FDE047"
            className="animate-star-twinkle"
            style={{ animationDelay: '0.8s' }}
          />
        </svg>
      </div>
    );
  }

  // 'ny-gold' (Yolka & Golden Ornaments)
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
      <svg viewBox="0 0 360 112" preserveAspectRatio="none" className="w-full h-full">
        {/* Top Festive Garland Arc */}
        <path
          d="M0 10 Q60 32 120 12 T240 14 T360 10"
          fill="none"
          stroke="#14532D"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M0 10 Q60 32 120 12 T240 14 T360 10"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="1.2"
          strokeDasharray="4 6"
          opacity="0.8"
        />

        {/* Hanging Ornaments */}
        <line x1="60" y1="20" x2="60" y2="36" stroke="#FDE68A" strokeWidth="1" />
        <circle cx="60" cy="40" r="5" fill="#EF4444" />
        <circle cx="58.5" cy="38.5" r="1.4" fill="#FCA5A5" />

        <line x1="150" y1="18" x2="150" y2="31" stroke="#FDE68A" strokeWidth="1" />
        <circle cx="150" cy="35" r="4.5" fill="#F59E0B" />
        <circle cx="148.5" cy="33.5" r="1.2" fill="#FEF08A" />

        <line x1="255" y1="16" x2="255" y2="34" stroke="#FDE68A" strokeWidth="1" />
        <circle cx="255" cy="38" r="5" fill="#38BDF8" />
        <circle cx="253.5" cy="36.5" r="1.3" fill="#E0F2FE" />

        <line x1="315" y1="17" x2="315" y2="28" stroke="#FDE68A" strokeWidth="1" />
        <circle cx="315" cy="32" r="4" fill="#FACC15" />

        {/* Twinkling Garland Lights */}
        <circle cx="28" cy="17" r="2" fill="#FACC15" className="animate-star-twinkle" />
        <circle
          cx="96"
          cy="19"
          r="2"
          fill="#F87171"
          className="animate-star-twinkle"
          style={{ animationDelay: '0.6s' }}
        />
        <circle
          cx="204"
          cy="15"
          r="2"
          fill="#38BDF8"
          className="animate-star-twinkle"
          style={{ animationDelay: '1.1s' }}
        />
        <circle
          cx="288"
          cy="18"
          r="2"
          fill="#FACC15"
          className="animate-star-twinkle"
          style={{ animationDelay: '0.3s' }}
        />
      </svg>

      {SNOWFLAKES.slice(0, 7).map((flake, idx) => (
        <span
          key={idx}
          className="absolute top-0 rounded-full bg-[#FEF08A] animate-snow-fall"
          style={{
            left: flake.left,
            width: `${flake.size}px`,
            height: `${flake.size}px`,
            animationDelay: flake.delay,
            animationDuration: flake.duration,
            boxShadow: '0 0 6px rgba(250,204,21,0.8)',
          }}
        />
      ))}
    </div>
  );
}

export function BannerDisplay({
  bannerId,
  bannerUrl,
  alt,
  className = 'w-full h-full',
}: BannerDisplayProps) {
  const safeUrl = bannerUrl?.trim();
  if (safeUrl && isSafeMediaUrl(safeUrl)) {
    return (
      <img
        src={safeUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        className={`${className} object-cover`}
      />
    );
  }

  const custom = parseCustomBannerId(bannerId);
  if (custom) {
    const backgroundImage =
      custom.pattern === 'radial'
        ? `radial-gradient(circle at 30% 35%, ${custom.color2}, ${custom.color1} 72%)`
        : `linear-gradient(125deg, ${custom.color1}, ${custom.color2}, ${custom.color1})`;

    const isAnimated = custom.pattern === 'wave' || custom.pattern === 'shimmer';

    return (
      <div
        className={`relative overflow-hidden ${className} ${
          isAnimated ? 'animate-banner-pan' : ''
        }`}
        style={{
          backgroundImage,
          backgroundSize: isAnimated ? '200% 200%' : '100% 100%',
        }}
      >
        {custom.pattern === 'grid' && (
          <div className="absolute inset-0 banner-grid-overlay opacity-75" />
        )}
        {custom.pattern === 'shimmer' && (
          <div
            className="absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                'radial-gradient(circle at 80% 20%, rgba(255,255,255,0.65), transparent 45%)',
            }}
          />
        )}
      </div>
    );
  }

  const preset = getBannerPreset(bannerId);
  return (
    <div className={`relative overflow-hidden ${className} ${preset.gradientClass}`}>
      {preset.overlayGrid && (
        <div className="absolute inset-0 banner-grid-overlay opacity-70" />
      )}
      {preset.themeScene && <NewYearSceneOverlay scene={preset.themeScene} />}
    </div>
  );
}
