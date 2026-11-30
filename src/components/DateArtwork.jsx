import React, { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { resolveCardMedia } from '../utils/mediaLinks';

const PALETTES = {
  'sunset-picnic': { bg1: '#F7D4BC', bg2: '#D8826B', ink: '#3B1D1E', accent: '#FCEAD8' },
  'candle-bistro': { bg1: '#3D1B24', bg2: '#732937', ink: '#FAF2EB', accent: '#F2B98A' },
  'pottery-wheel': { bg1: '#E9DCCE', bg2: '#C79B7D', ink: '#2F1F18', accent: '#FBF5EE' },
  'coffee-hop': { bg1: '#EFE3D3', bg2: '#C59A73', ink: '#321E14', accent: '#FFF9F2' },
  'jazz-club': { bg1: '#23283B', bg2: '#513748', ink: '#F9ECE2', accent: '#E6AE75' },
  'stargazing': { bg1: '#171C2F', bg2: '#333C5E', ink: '#FBF6EE', accent: '#F3D492' },
  'pasta-night': { bg1: '#F3DFC8', bg2: '#D88D5E', ink: '#381F17', accent: '#FFF8F0' },
  'gallery-walk': { bg1: '#EAE7E0', bg2: '#B8B0A2', ink: '#242220', accent: '#C66B53' },
  'random-walk': { bg1: '#DCE6DC', bg2: '#7C9B84', ink: '#1E2D24', accent: '#FAF6EE' },
  'home-cinema': { bg1: '#2D2130', bg2: '#5B3E52', ink: '#FAF0E6', accent: '#F7C97E' },
  'vinyl-tea': { bg1: '#E6D6CE', bg2: '#9E6E6B', ink: '#2B181C', accent: '#FDF7F3' },
  'arcade-battle': { bg1: '#E2D8EC', bg2: '#8973A3', ink: '#261A33', accent: '#F9D689' },
  'portrait-paint': { bg1: '#F4E3DC', bg2: '#D48F84', ink: '#341B1E', accent: '#FFF9F5' },
  'dawn-drive': { bg1: '#F4DFC8', bg2: '#8BA6B5', ink: '#1E2B36', accent: '#FFF5E1' },
  'late-brunch': { bg1: '#F6E8DA', bg2: '#E1A48A', ink: '#3A211C', accent: '#FFFDF9' },
  'home-spa': { bg1: '#E4EBE4', bg2: '#8EA695', ink: '#1E2D24', accent: '#FAF7F0' },
  'custom-spark': { bg1: '#F2DCD6', bg2: '#B96B6B', ink: '#2D171C', accent: '#FFF6EF' },
};

export default function DateArtwork({ theme = 'custom-spark', imageUrl, sourceUrl, className = '' }) {
  const { displayImageUrl, linkUrl, linkLabel } = resolveCardMedia(imageUrl, sourceUrl);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [displayImageUrl]);

  const linkPill = linkUrl ? (
    <a
      href={linkUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="artwork-link-pill"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <span>{linkLabel}</span>
      <ExternalLink size={12} />
    </a>
  ) : null;

  if (displayImageUrl && !imgError) {
    return (
      <div className={`artwork-frame ${className}`}>
        <img
          src={displayImageUrl}
          alt=""
          className="artwork-photo"
          loading="lazy"
          onError={() => setImgError(true)}
        />
        <div className="artwork-scrim" />
        {linkPill}
      </div>
    );
  }

  const p = PALETTES[theme] || PALETTES['custom-spark'];
  const gradId = `grad-${theme}`;

  return (
    <div className={`artwork-frame ${className}`}>
      <svg viewBox="0 0 400 260" className="artwork-svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={p.bg1} />
            <stop offset="100%" stopColor={p.bg2} />
          </linearGradient>
        </defs>
        <rect width="400" height="260" fill={`url(#${gradId})`} />

        {/* Soft ambient editorial halos */}
        <circle cx="320" cy="48" r="78" fill={p.accent} opacity="0.22" />
        <circle cx="75" cy="215" r="95" fill={p.ink} opacity="0.06" />

        {theme === 'sunset-picnic' && (
          <g>
            <circle cx="200" cy="118" r="48" fill={p.accent} opacity="0.88" />
            <path d="M0 170 Q120 146 240 165 T400 155 L400 260 L0 260 Z" fill={p.ink} opacity="0.18" />
            <path d="M75 215 L325 215 L350 250 L50 250 Z" fill={p.accent} opacity="0.85" />
            <line x1="115" y1="215" x2="100" y2="250" stroke={p.ink} strokeOpacity="0.2" strokeWidth="2" />
            <line x1="200" y1="215" x2="200" y2="250" stroke={p.ink} strokeOpacity="0.2" strokeWidth="2" />
            <line x1="285" y1="215" x2="300" y2="250" stroke={p.ink} strokeOpacity="0.2" strokeWidth="2" />
            <rect x="176" y="182" width="48" height="32" rx="6" fill={p.ink} opacity="0.8" />
            <path d="M188 182 Q200 165 212 182" fill="none" stroke={p.ink} strokeWidth="2.5" />
            <circle cx="248" cy="196" r="8" fill={p.ink} opacity="0.7" />
          </g>
        )}

        {theme === 'candle-bistro' && (
          <g>
            <ellipse cx="200" cy="218" rx="135" ry="26" fill={p.accent} opacity="0.16" />
            <rect x="194" y="132" width="12" height="72" rx="3" fill={p.ink} opacity="0.92" />
            <path d="M200 100 Q210 116 200 128 Q190 116 200 100 Z" fill={p.accent} />
            <circle cx="200" cy="114" r="24" fill={p.accent} opacity="0.24" />
            {/* Wine glasses */}
            <path d="M132 150 L152 150 Q154 176 142 180 Q130 176 132 150 Z" fill="none" stroke={p.ink} strokeWidth="2" />
            <line x1="142" y1="180" x2="142" y2="206" stroke={p.ink} strokeWidth="2" />
            <line x1="132" y1="206" x2="152" y2="206" stroke={p.ink} strokeWidth="2" />
            <path d="M248 150 L268 150 Q270 176 258 180 Q246 176 248 150 Z" fill="none" stroke={p.ink} strokeWidth="2" />
            <line x1="258" y1="180" x2="258" y2="206" stroke={p.ink} strokeWidth="2" />
            <line x1="248" y1="206" x2="268" y2="206" stroke={p.ink} strokeWidth="2" />
          </g>
        )}

        {theme === 'pottery-wheel' && (
          <g>
            <ellipse cx="200" cy="208" rx="92" ry="18" fill={p.ink} opacity="0.22" />
            <path d="M158 198 C154 150 172 135 170 105 L230 105 C228 135 246 150 242 198 Z" fill={p.accent} />
            <ellipse cx="200" cy="105" rx="30" ry="8" fill={p.ink} opacity="0.25" />
            <path d="M140 165 Q162 158 175 172" fill="none" stroke={p.ink} strokeWidth="3" strokeLinecap="round" />
            <path d="M260 155 Q238 148 225 162" fill="none" stroke={p.ink} strokeWidth="3" strokeLinecap="round" />
            <circle cx="305" cy="90" r="18" fill="none" stroke={p.ink} strokeWidth="1.5" strokeDasharray="4 4" />
          </g>
        )}

        {theme === 'coffee-hop' && (
          <g>
            <path d="M135 128 L225 128 L215 196 Q180 212 145 196 Z" fill={p.accent} />
            <path d="M223 140 Q248 140 248 160 Q248 180 220 178" fill="none" stroke={p.accent} strokeWidth="6" strokeLinecap="round" />
            <ellipse cx="180" cy="206" rx="68" ry="12" fill={p.ink} opacity="0.18" />
            <path d="M162 110 Q156 92 166 78" fill="none" stroke={p.ink} strokeWidth="2" strokeLinecap="round" opacity="0.55" />
            <path d="M182 106 Q176 86 186 72" fill="none" stroke={p.ink} strokeWidth="2" strokeLinecap="round" opacity="0.55" />
            <path d="M202 110 Q196 92 206 78" fill="none" stroke={p.ink} strokeWidth="2" strokeLinecap="round" opacity="0.55" />
            {/* Croissant */}
            <path d="M258 192 Q295 162 328 192 Q295 208 258 192 Z" fill={p.ink} opacity="0.72" />
          </g>
        )}

        {theme === 'jazz-club' && (
          <g>
            <circle cx="145" cy="142" r="56" fill={p.ink} opacity="0.14" stroke={p.accent} strokeWidth="2" />
            <circle cx="145" cy="142" r="40" fill="none" stroke={p.accent} strokeWidth="1" opacity="0.5" />
            <circle cx="145" cy="142" r="14" fill={p.accent} />
            <path d="M235 88 L235 178" stroke={p.accent} strokeWidth="3" strokeLinecap="round" />
            <path d="M235 88 L292 74 L292 164" fill="none" stroke={p.accent} strokeWidth="3" strokeLinecap="round" />
            <ellipse cx="225" cy="180" rx="14" ry="10" fill={p.accent} />
            <ellipse cx="282" cy="166" rx="14" ry="10" fill={p.accent} />
          </g>
        )}

        {theme === 'stargazing' && (
          <g>
            <path d="M285 68 A32 32 0 1 0 322 108 A24 24 0 1 1 285 68 Z" fill={p.accent} />
            {[
              [70, 55, 2.5], [115, 88, 1.8], [168, 46, 3], [218, 82, 2],
              [96, 134, 2], [248, 52, 1.8], [340, 140, 2.5], [190, 128, 1.8],
            ].map(([cx, cy, r], i) => (
              <circle key={i} cx={cx} cy={cy} r={r} fill={p.ink} opacity="0.9" />
            ))}
            <polyline points="115,88 168,46 218,82 190,128 115,88" fill="none" stroke={p.accent} strokeWidth="1" opacity="0.45" strokeDasharray="3 3" />
            <path d="M0 212 Q110 174 220 202 T400 188 L400 260 L0 260 Z" fill="#0D101C" opacity="0.65" />
          </g>
        )}

        {theme === 'pasta-night' && (
          <g>
            <circle cx="200" cy="136" r="68" fill={p.accent} />
            <circle cx="200" cy="136" r="52" fill="none" stroke={p.ink} strokeWidth="1.5" opacity="0.25" />
            <path d="M164 136 Q182 112 200 136 T236 136" fill="none" stroke={p.ink} strokeWidth="3.5" strokeLinecap="round" />
            <path d="M168 148 Q186 126 204 148 T232 148" fill="none" stroke={p.ink} strokeWidth="3.5" strokeLinecap="round" opacity="0.7" />
            <circle cx="194" cy="122" r="7" fill="#C4533F" />
            <circle cx="212" cy="130" r="6" fill="#C4533F" />
            <path d="M200 112 Q212 100 220 110 Q208 122 200 112 Z" fill="#5D7D5B" />
          </g>
        )}

        {theme === 'gallery-walk' && (
          <g>
            <rect x="86" y="54" width="96" height="126" rx="3" fill="#FAF7F2" stroke={p.ink} strokeWidth="2.5" />
            <circle cx="134" cy="108" r="24" fill={p.accent} opacity="0.88" />
            <path d="M104 160 L134 124 L164 160 Z" fill={p.ink} opacity="0.75" />
            <rect x="218" y="72" width="96" height="108" rx="3" fill="#FAF7F2" stroke={p.ink} strokeWidth="2.5" />
            <path d="M236 146 Q266 94 296 146" fill="none" stroke={p.ink} strokeWidth="3" />
            <circle cx="266" cy="105" r="9" fill={p.accent} />
          </g>
        )}

        {theme === 'random-walk' && (
          <g>
            <path d="M50 205 C110 155 155 180 200 132 C245 84 290 124 350 68" fill="none" stroke={p.accent} strokeWidth="4" strokeDasharray="8 8" strokeLinecap="round" />
            <circle cx="200" cy="132" r="26" fill={p.accent} />
            <path d="M200 116 L206 132 L200 148 L194 132 Z" fill={p.ink} />
            <circle cx="50" cy="205" r="7" fill={p.ink} />
            <circle cx="350" cy="68" r="9" fill={p.ink} />
          </g>
        )}

        {theme === 'home-cinema' && (
          <g>
            <path d="M0 44 Q100 84 200 44 T400 44" fill="none" stroke={p.accent} strokeWidth="2" opacity="0.7" />
            {[50, 100, 150, 200, 250, 300, 350].map((x, idx) => (
              <circle key={idx} cx={x} cy={idx % 2 === 0 ? 58 : 48} r="4.5" fill={p.accent} />
            ))}
            <rect x="115" y="92" width="170" height="106" rx="10" fill={p.ink} opacity="0.18" stroke={p.accent} strokeWidth="2" />
            <polygon points="188,128 188,164 220,146" fill={p.accent} />
          </g>
        )}

        {theme === 'vinyl-tea' && (
          <g>
            <circle cx="156" cy="135" r="58" fill={p.ink} opacity="0.88" />
            <circle cx="156" cy="135" r="42" fill="none" stroke={p.accent} strokeWidth="1" opacity="0.3" />
            <circle cx="156" cy="135" r="20" fill={p.accent} />
            <circle cx="156" cy="135" r="4" fill={p.ink} />
            <path d="M236 140 L306 140 Q304 188 271 190 Q238 188 236 140 Z" fill={p.accent} />
            <path d="M304 148 Q322 148 322 164 Q322 178 300 176" fill="none" stroke={p.accent} strokeWidth="4" />
          </g>
        )}

        {theme === 'arcade-battle' && (
          <g>
            <circle cx="164" cy="136" r="46" fill={p.accent} />
            <circle cx="150" cy="122" r="5" fill={p.ink} />
            <circle cx="168" cy="116" r="5" fill={p.ink} />
            <circle cx="164" cy="134" r="5" fill={p.ink} />
            <path d="M250 104 L274 104 L268 184 L256 184 Z" fill={p.ink} opacity="0.82" />
            <circle cx="262" cy="96" r="12" fill={p.ink} opacity="0.82" />
            <rect x="255" y="114" width="14" height="6" fill={p.accent} />
          </g>
        )}

        {theme === 'portrait-paint' && (
          <g>
            <rect x="116" y="64" width="76" height="106" rx="4" transform="rotate(-6 154 117)" fill={p.accent} stroke={p.ink} strokeWidth="2" />
            <rect x="208" y="72" width="76" height="106" rx="4" transform="rotate(6 246 125)" fill={p.accent} stroke={p.ink} strokeWidth="2" />
            <circle cx="150" cy="108" r="14" fill="none" stroke={p.ink} strokeWidth="2" />
            <path d="M134 146 Q150 128 166 146" fill="none" stroke={p.ink} strokeWidth="2" />
            <circle cx="246" cy="114" r="14" fill="none" stroke={p.ink} strokeWidth="2" />
            <path d="M230 152 Q246 134 262 152" fill="none" stroke={p.ink} strokeWidth="2" />
          </g>
        )}

        {theme === 'dawn-drive' && (
          <g>
            <circle cx="200" cy="152" r="44" fill={p.accent} />
            <path d="M0 165 Q95 135 190 165 T400 155 L400 260 L0 260 Z" fill={p.ink} opacity="0.28" />
            <path d="M165 260 L195 168 L205 168 L235 260 Z" fill={p.accent} opacity="0.7" />
            <line x1="200" y1="176" x2="200" y2="250" stroke={p.ink} strokeWidth="2" strokeDasharray="8 8" opacity="0.5" />
          </g>
        )}

        {theme === 'late-brunch' && (
          <g>
            <circle cx="155" cy="145" r="52" fill={p.accent} />
            <circle cx="155" cy="145" r="22" fill="#F2B157" />
            <path d="M242 188 L262 120 L282 188 Z" fill={p.ink} opacity="0.16" />
            <circle cx="250" cy="106" r="14" fill="#E88B84" />
            <circle cx="274" cy="102" r="15" fill="#F5D3C8" />
            <circle cx="262" cy="86" r="13" fill="#D46B64" />
            <line x1="262" y1="112" x2="262" y2="188" stroke="#4D6E52" strokeWidth="2.5" />
          </g>
        )}

        {theme === 'home-spa' && (
          <g>
            <path d="M200 72 C175 110 175 150 200 185 C225 150 225 110 200 72 Z" fill={p.accent} opacity="0.92" />
            <path d="M160 105 C140 132 152 168 188 182" fill="none" stroke={p.ink} strokeWidth="2" opacity="0.45" />
            <path d="M240 105 C260 132 248 168 212 182" fill="none" stroke={p.ink} strokeWidth="2" opacity="0.45" />
            <ellipse cx="200" cy="196" rx="64" ry="11" fill={p.ink} opacity="0.16" />
          </g>
        )}

        {theme === 'custom-spark' && (
          <g>
            <path
              d="M200 72 L214 114 L256 128 L214 142 L200 184 L186 142 L144 128 L186 114 Z"
              fill={p.accent}
            />
            <circle cx="136" cy="86" r="5" fill={p.accent} opacity="0.8" />
            <circle cx="266" cy="166" r="6" fill={p.accent} opacity="0.8" />
            <circle cx="272" cy="88" r="3.5" fill={p.ink} opacity="0.5" />
          </g>
        )}
      </svg>
      {linkPill}
    </div>
  );
}
