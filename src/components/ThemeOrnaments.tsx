import React, { useState } from 'react';
import sakuraFujiBackdrop from '../assets/images/sakura_fuji_backdrop_1795053491733.jpg';

export const NotepadSpiralHoles: React.FC = () => (
  <div className="flex items-center justify-between px-8 pt-4 pb-1 select-none" aria-hidden="true">
    {Array.from({ length: 8 }).map((_, i) => (
      <span
        key={i}
        className="w-3.5 h-3.5 rounded-full bg-[#E8EEF8] border border-[#D4DFEF] shadow-[inset_0_1px_2px_rgba(46,41,78,0.12)]"
      />
    ))}
  </div>
);

export const FloralVineDivider: React.FC = () => (
  <svg
    viewBox="0 0 420 44"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="w-full max-w-[380px] h-9 my-1 select-none"
    aria-hidden="true"
  >
    <path
      d="M12 25C58 10 105 34 156 22C207 10 258 34 312 22C354 13 386 24 408 16"
      stroke="#7CC49E"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    {/* Leaves */}
    <ellipse cx="44" cy="15" rx="9" ry="4" transform="rotate(-24 44 15)" fill="#A9DFBF" />
    <ellipse cx="100" cy="27" rx="8" ry="3.8" transform="rotate(18 100 27)" fill="#A9DFBF" />
    <ellipse cx="182" cy="14" rx="9" ry="4" transform="rotate(-15 182 14)" fill="#A9DFBF" />
    <ellipse cx="252" cy="28" rx="8.5" ry="3.8" transform="rotate(20 252 28)" fill="#A9DFBF" />
    <ellipse cx="326" cy="15" rx="8" ry="3.6" transform="rotate(-18 326 15)" fill="#A9DFBF" />
    <ellipse cx="378" cy="24" rx="7" ry="3.4" transform="rotate(15 378 24)" fill="#A9DFBF" />
    {/* Petals & Blossoms */}
    <g transform="translate(72 20)">
      {[0, 72, 144, 216, 288].map((deg) => (
        <circle
          key={deg}
          cx={Math.cos((deg * Math.PI) / 180) * 5.2}
          cy={Math.sin((deg * Math.PI) / 180) * 5.2}
          r="3.8"
          fill="#F999B7"
        />
      ))}
      <circle cx="0" cy="0" r="3" fill="#FDE068" />
    </g>
    <g transform="translate(142 25)">
      {[0, 72, 144, 216, 288].map((deg) => (
        <circle
          key={deg}
          cx={Math.cos((deg * Math.PI) / 180) * 4.4}
          cy={Math.sin((deg * Math.PI) / 180) * 4.4}
          r="3.2"
          fill="#B39DDB"
        />
      ))}
      <circle cx="0" cy="0" r="2.5" fill="#FDE068" />
    </g>
    <g transform="translate(216 18)">
      {[0, 72, 144, 216, 288].map((deg) => (
        <circle
          key={deg}
          cx={Math.cos((deg * Math.PI) / 180) * 4.6}
          cy={Math.sin((deg * Math.PI) / 180) * 4.6}
          r="3.4"
          fill="#89B9F0"
        />
      ))}
      <circle cx="0" cy="0" r="2.6" fill="#FDE068" />
    </g>
    <g transform="translate(292 26)">
      {[0, 72, 144, 216, 288].map((deg) => (
        <circle
          key={deg}
          cx={Math.cos((deg * Math.PI) / 180) * 5.2}
          cy={Math.sin((deg * Math.PI) / 180) * 5.2}
          r="3.8"
          fill="#F999B7"
        />
      ))}
      <circle cx="0" cy="0" r="3" fill="#FDE068" />
    </g>
    <g transform="translate(362 19)">
      {[0, 72, 144, 216, 288].map((deg) => (
        <circle
          key={deg}
          cx={Math.cos((deg * Math.PI) / 180) * 4.4}
          cy={Math.sin((deg * Math.PI) / 180) * 4.4}
          r="3.1"
          fill="#B39DDB"
        />
      ))}
      <circle cx="0" cy="0" r="2.4" fill="#FDE068" />
    </g>
    {/* Tiny accent confetti dots */}
    <ellipse cx="28" cy="34" rx="4" ry="1.8" transform="rotate(20 28 34)" fill="#F999B7" opacity="0.7" />
    <ellipse cx="114" cy="11" rx="3.5" ry="1.6" transform="rotate(-15 114 11)" fill="#B39DDB" opacity="0.7" />
    <ellipse cx="338" cy="33" rx="3.5" ry="1.6" transform="rotate(14 338 33)" fill="#89B9F0" opacity="0.7" />
  </svg>
);

export const ComposerCornerBlossom: React.FC = () => (
  <svg
    viewBox="0 0 84 44"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="w-20 h-10 pointer-events-none select-none"
    aria-hidden="true"
  >
    <ellipse cx="28" cy="34" rx="7" ry="3" transform="rotate(-24 28 34)" fill="#88CEAA" />
    <ellipse cx="48" cy="36" rx="6.5" ry="2.8" transform="rotate(16 48 36)" fill="#88CEAA" />
    <g transform="translate(36 22)">
      {[0, 72, 144, 216, 288].map((deg) => (
        <circle
          key={deg}
          cx={Math.cos((deg * Math.PI) / 180) * 4.2}
          cy={Math.sin((deg * Math.PI) / 180) * 4.2}
          r="3"
          fill="#B39DDB"
        />
      ))}
      <circle cx="0" cy="0" r="2.2" fill="#FDE068" />
    </g>
    <g transform="translate(64 23)">
      {[0, 72, 144, 216, 288].map((deg) => (
        <circle
          key={deg}
          cx={Math.cos((deg * Math.PI) / 180) * 5.6}
          cy={Math.sin((deg * Math.PI) / 180) * 5.6}
          r="4.1"
          fill="#F999B7"
        />
      ))}
      <circle cx="0" cy="0" r="3" fill="#FDE068" />
    </g>
  </svg>
);

export const MarginClimbingVine: React.FC = () => (
  <svg
    viewBox="0 0 28 240"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="w-6 h-full min-h-[180px] shrink-0 select-none"
    aria-hidden="true"
  >
    <path
      d="M14 4C8 44 20 84 13 124C7 164 20 202 14 236"
      stroke="#85C7A5"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <ellipse cx="8" cy="28" rx="6" ry="3" transform="rotate(-30 8 28)" fill="#A9DFBF" />
    <ellipse cx="20" cy="64" rx="6" ry="3" transform="rotate(28 20 64)" fill="#A9DFBF" />
    <ellipse cx="9" cy="112" rx="6" ry="3" transform="rotate(-28 9 112)" fill="#A9DFBF" />
    <ellipse cx="19" cy="158" rx="6" ry="3" transform="rotate(25 19 158)" fill="#A9DFBF" />
    <ellipse cx="9" cy="204" rx="6" ry="3" transform="rotate(-25 9 204)" fill="#A9DFBF" />
    <g transform="translate(14 86)">
      {[0, 72, 144, 216, 288].map((deg) => (
        <circle
          key={deg}
          cx={Math.cos((deg * Math.PI) / 180) * 4}
          cy={Math.sin((deg * Math.PI) / 180) * 4}
          r="2.8"
          fill="#B39DDB"
        />
      ))}
      <circle cx="0" cy="0" r="2" fill="#FDE068" />
    </g>
    <g transform="translate(15 182)">
      {[0, 72, 144, 216, 288].map((deg) => (
        <circle
          key={deg}
          cx={Math.cos((deg * Math.PI) / 180) * 4}
          cy={Math.sin((deg * Math.PI) / 180) * 4}
          r="2.8"
          fill="#F999B7"
        />
      ))}
      <circle cx="0" cy="0" r="2" fill="#FDE068" />
    </g>
  </svg>
);

export const ArtDecoHeaderOrnament: React.FC = () => (
  <svg
    viewBox="0 0 360 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="w-full max-w-[340px] h-6 my-1.5 select-none"
    aria-hidden="true"
  >
    <line x1="0" y1="14" x2="146" y2="14" stroke="#D4AF37" strokeOpacity="0.45" strokeWidth="1" />
    <line x1="214" y1="14" x2="360" y2="14" stroke="#D4AF37" strokeOpacity="0.45" strokeWidth="1" />
    <line x1="40" y1="18" x2="142" y2="18" stroke="#D4AF37" strokeOpacity="0.25" strokeWidth="1" />
    <line x1="218" y1="18" x2="320" y2="18" stroke="#D4AF37" strokeOpacity="0.25" strokeWidth="1" />
    <polygon points="180,3 194,14 180,25 166,14" stroke="#D4AF37" strokeWidth="1.2" fill="#18212C" />
    <polygon points="180,7 188,14 180,21 172,14" fill="#D4AF37" fillOpacity="0.85" />
    <polygon points="154,14 160,10 166,14 160,18" stroke="#D4AF37" strokeWidth="1" />
    <polygon points="194,14 200,10 206,14 200,18" stroke="#D4AF37" strokeWidth="1" />
  </svg>
);

export const ArtDecoCornerFrame: React.FC = () => (
  <>
    <svg
      viewBox="0 0 28 28"
      fill="none"
      className="w-6 h-6 absolute top-2.5 left-2.5 pointer-events-none select-none"
      aria-hidden="true"
    >
      <path d="M1 27V1H27" stroke="#D4AF37" strokeOpacity="0.7" strokeWidth="1.4" />
      <path d="M6 20V6H20" stroke="#D4AF37" strokeOpacity="0.4" strokeWidth="1" />
    </svg>
    <svg
      viewBox="0 0 28 28"
      fill="none"
      className="w-6 h-6 absolute top-2.5 right-2.5 pointer-events-none select-none"
      aria-hidden="true"
    >
      <path d="M27 27V1H1" stroke="#D4AF37" strokeOpacity="0.7" strokeWidth="1.4" />
      <path d="M22 20V6H8" stroke="#D4AF37" strokeOpacity="0.4" strokeWidth="1" />
    </svg>
  </>
);

export const CyberpunkHeaderOrnament: React.FC = () => (
  <svg
    viewBox="0 0 360 18"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="w-full max-w-[360px] h-4 my-2 select-none"
    aria-hidden="true"
  >
    <line x1="0" y1="9" x2="112" y2="9" stroke="#00F0FF" strokeOpacity="0.75" strokeWidth="1.5" />
    <path d="M112 9L122 3H164L172 9" stroke="#FCEE09" strokeWidth="1.5" />
    <rect x="176" y="5" width="8" height="8" fill="#FF2A85" />
    <path d="M188 9L196 15H238L248 9" stroke="#00F0FF" strokeWidth="1.5" />
    <line x1="248" y1="9" x2="360" y2="9" stroke="#FF2A85" strokeOpacity="0.7" strokeWidth="1.5" />
  </svg>
);

export const CyberpunkCornerFrame: React.FC = () => (
  <>
    <svg
      viewBox="0 0 28 28"
      fill="none"
      className="w-6 h-6 absolute top-2 left-2 pointer-events-none select-none"
      aria-hidden="true"
    >
      <path d="M2 24V2H24" stroke="#00F0FF" strokeOpacity="0.85" strokeWidth="1.8" />
      <rect x="2" y="2" width="4" height="4" fill="#FCEE09" />
    </svg>
    <svg
      viewBox="0 0 28 28"
      fill="none"
      className="w-6 h-6 absolute top-2 right-2 pointer-events-none select-none"
      aria-hidden="true"
    >
      <path d="M26 24V2H4" stroke="#FF2A85" strokeOpacity="0.85" strokeWidth="1.8" />
      <rect x="22" y="2" width="4" height="4" fill="#00F0FF" />
    </svg>
  </>
);

export const SakuraBackdrop: React.FC = () => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden"
      aria-hidden="true"
    >
      {!imgFailed ? (
        <img
          src={sakuraFujiBackdrop}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-center opacity-95"
        />
      ) : (
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="sakuraSkyFallback" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#EEF3FA" />
              <stop offset="55%" stopColor="#FDF6F8" />
              <stop offset="100%" stopColor="#FCE9EE" />
            </linearGradient>
          </defs>
          <rect width="1440" height="900" fill="url(#sakuraSkyFallback)" />
          <path
            d="M890 770 Q985 715 1030 670 Q1050 672 1068 670 Q1115 718 1215 770 Z"
            fill="#9BA9BE"
            opacity="0.45"
          />
          <path
            d="M1014 686 Q1030 670 1049 671 Q1068 670 1084 686 L1068 696 L1056 689 L1048 697 L1035 689 Z"
            fill="#FFFFFF"
            opacity="0.8"
          />
        </svg>
      )}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(253, 248, 249, 0.16) 0%, rgba(253, 248, 249, 0.08) 55%, rgba(248, 238, 242, 0.22) 100%)',
        }}
      />
    </div>
  );
};

export const SakuraBranchDivider: React.FC = () => (
  <svg
    viewBox="0 0 400 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="w-full max-w-[380px] h-8 my-1.5 select-none"
    aria-hidden="true"
  >
    <path
      d="M8 24C68 18 126 27 188 19C252 11 318 22 392 14"
      stroke="#8D6E76"
      strokeOpacity="0.65"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <ellipse cx="116" cy="24" rx="7" ry="2.8" transform="rotate(18 116 24)" fill="#B5CBB7" />
    <ellipse cx="268" cy="14" rx="7" ry="2.8" transform="rotate(-16 268 14)" fill="#B5CBB7" />
    <g transform="translate(68 20)">
      {[0, 72, 144, 216, 288].map((deg) => (
        <ellipse
          key={deg}
          cx={Math.cos((deg * Math.PI) / 180) * 4.8}
          cy={Math.sin((deg * Math.PI) / 180) * 4.8}
          rx="3.4"
          ry="2.6"
          transform={`rotate(${deg} ${Math.cos((deg * Math.PI) / 180) * 4.8} ${
            Math.sin((deg * Math.PI) / 180) * 4.8
          })`}
          fill="#F9B8CB"
        />
      ))}
      <circle cx="0" cy="0" r="2" fill="#D97B93" />
    </g>
    <g transform="translate(184 19)">
      {[0, 72, 144, 216, 288].map((deg) => (
        <ellipse
          key={deg}
          cx={Math.cos((deg * Math.PI) / 180) * 5.2}
          cy={Math.sin((deg * Math.PI) / 180) * 5.2}
          rx="3.6"
          ry="2.8"
          transform={`rotate(${deg} ${Math.cos((deg * Math.PI) / 180) * 5.2} ${
            Math.sin((deg * Math.PI) / 180) * 5.2
          })`}
          fill="#F7A7BF"
        />
      ))}
      <circle cx="0" cy="0" r="2.2" fill="#C85A78" />
    </g>
    <g transform="translate(324 17)">
      {[0, 72, 144, 216, 288].map((deg) => (
        <ellipse
          key={deg}
          cx={Math.cos((deg * Math.PI) / 180) * 4.4}
          cy={Math.sin((deg * Math.PI) / 180) * 4.4}
          rx="3.1"
          ry="2.4"
          transform={`rotate(${deg} ${Math.cos((deg * Math.PI) / 180) * 4.4} ${
            Math.sin((deg * Math.PI) / 180) * 4.4
          })`}
          fill="#FCD0DC"
        />
      ))}
      <circle cx="0" cy="0" r="1.9" fill="#D97B93" />
    </g>
    <ellipse cx="144" cy="11" rx="3.2" ry="1.6" transform="rotate(-22 144 11)" fill="#F9B8CB" opacity="0.8" />
    <ellipse cx="236" cy="28" rx="3.2" ry="1.6" transform="rotate(15 236 28)" fill="#F9B8CB" opacity="0.75" />
  </svg>
);

export const SakuraCornerBlossom: React.FC = () => (
  <svg
    viewBox="0 0 84 44"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="w-20 h-10 pointer-events-none select-none"
    aria-hidden="true"
  >
    <path d="M12 36C32 28 54 24 76 18" stroke="#8D6E76" strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round" />
    <ellipse cx="26" cy="34" rx="5.5" ry="2.4" transform="rotate(-20 26 34)" fill="#B5CBB7" />
    <g transform="translate(42 23)">
      {[0, 72, 144, 216, 288].map((deg) => (
        <ellipse
          key={deg}
          cx={Math.cos((deg * Math.PI) / 180) * 4.1}
          cy={Math.sin((deg * Math.PI) / 180) * 4.1}
          rx="2.9"
          ry="2.2"
          transform={`rotate(${deg} ${Math.cos((deg * Math.PI) / 180) * 4.1} ${
            Math.sin((deg * Math.PI) / 180) * 4.1
          })`}
          fill="#FCD0DC"
        />
      ))}
      <circle cx="0" cy="0" r="1.8" fill="#C85A78" />
    </g>
    <g transform="translate(65 20)">
      {[0, 72, 144, 216, 288].map((deg) => (
        <ellipse
          key={deg}
          cx={Math.cos((deg * Math.PI) / 180) * 5.2}
          cy={Math.sin((deg * Math.PI) / 180) * 5.2}
          rx="3.7"
          ry="2.8"
          transform={`rotate(${deg} ${Math.cos((deg * Math.PI) / 180) * 5.2} ${
            Math.sin((deg * Math.PI) / 180) * 5.2
          })`}
          fill="#F7A7BF"
        />
      ))}
      <circle cx="0" cy="0" r="2.2" fill="#9E3F5E" />
    </g>
  </svg>
);

