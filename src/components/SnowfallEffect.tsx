const CARD_FLAKES = [
  { left: '5%', delay: '0s', duration: '5.4s', size: 10, crystal: true },
  { left: '12%', delay: '1.6s', duration: '6.2s', size: 4, crystal: false },
  { left: '19%', delay: '0.7s', duration: '5.8s', size: 9, crystal: true },
  { left: '26%', delay: '2.9s', duration: '4.9s', size: 3.5, crystal: false },
  { left: '34%', delay: '1.1s', duration: '6.6s', size: 11, crystal: true },
  { left: '42%', delay: '3.4s', duration: '5.1s', size: 4, crystal: false },
  { left: '50%', delay: '0.4s', duration: '6.0s', size: 8, crystal: true },
  { left: '58%', delay: '2.2s', duration: '5.3s', size: 4.5, crystal: false },
  { left: '66%', delay: '1.4s', duration: '6.4s', size: 10, crystal: true },
  { left: '74%', delay: '3.8s', duration: '5.0s', size: 3.5, crystal: false },
  { left: '82%', delay: '0.9s', duration: '5.7s', size: 9, crystal: true },
  { left: '90%', delay: '2.4s', duration: '6.1s', size: 4, crystal: false },
  { left: '15%', delay: '4.1s', duration: '5.5s', size: 3.5, crystal: false },
  { left: '46%', delay: '4.6s', duration: '6.3s', size: 4, crystal: false },
  { left: '71%', delay: '4.3s', duration: '5.6s', size: 8, crystal: true },
  { left: '95%', delay: '1.8s', duration: '5.2s', size: 3.5, crystal: false },
];

export function SnowfallEffect() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-30"
    >
      {CARD_FLAKES.map((flake, idx) =>
        flake.crystal ? (
          <svg
            key={idx}
            viewBox="0 0 24 24"
            className="absolute top-0 text-white/90 animate-card-snow"
            style={{
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              animationDelay: flake.delay,
              animationDuration: flake.duration,
              filter: 'drop-shadow(0 0 4px rgba(186,230,253,0.9))',
            }}
          >
            <g stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="12" y1="2" x2="12" y2="22" />
              <line x1="3.3" y1="7" x2="20.7" y2="17" />
              <line x1="20.7" y1="7" x2="3.3" y2="17" />
            </g>
          </svg>
        ) : (
          <span
            key={idx}
            className="absolute top-0 rounded-full bg-white animate-card-snow"
            style={{
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              animationDelay: flake.delay,
              animationDuration: flake.duration,
              boxShadow: '0 0 6px rgba(224,242,254,0.95)',
            }}
          />
        ),
      )}
    </div>
  );
}
