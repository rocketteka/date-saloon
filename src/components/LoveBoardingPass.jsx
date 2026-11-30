import React from 'react';
import { Calendar, Clock, Infinity as InfinityIcon, Luggage, MapPin, Plane, Sparkles, Users } from 'lucide-react';

const CITY_CODES = {
  астана: 'NQZ',
  astana: 'NQZ',
  'astana city': 'NQZ',
  нурсултан: 'NQZ',
  алматы: 'ALA',
  almaty: 'ALA',
  шымкент: 'CIT',
  shymkent: 'CIT',
  караганда: 'KGF',
  актау: 'SCO',
  атырау: 'GUW',
  павлодар: 'PWQ',
  москва: 'MOW',
  moscow: 'MOW',
  петербург: 'LED',
  спб: 'LED',
  дубай: 'DXB',
  dubai: 'DXB',
  стамбул: 'IST',
  istanbul: 'IST',
  париж: 'PAR',
  paris: 'PAR',
};

function getAirportCode(cityRaw) {
  const clean = (cityRaw || '').trim().toLowerCase();
  if (!clean) return 'LOVE';
  for (const [key, code] of Object.entries(CITY_CODES)) {
    if (clean.includes(key)) return code;
  }
  const letters = clean.replace(/[^a-zа-яё]/gi, '').slice(0, 3).toUpperCase();
  return letters || 'LOVE';
}

export default function LoveBoardingPass({ partner1Name, partner2Name, city }) {
  const p1 = (partner1Name || '').trim() || 'Он';
  const p2 = (partner2Name || '').trim() || 'Она';
  const cityText = (city || '').trim() || 'АСТАНА';
  const airportCode = getAirportCode(cityText);

  return (
    <div className="bp-card" aria-label="Предпросмотр посадочного талона Love Airlines">
      {/* Main Left Ticket */}
      <div className="bp-main">
        {/* Sunset clouds + heart contrail background layer */}
        <div className="bp-sky-art" aria-hidden="true">
          <svg viewBox="0 0 420 150" preserveAspectRatio="xMaxYMin slice" className="bp-sky-svg">
            <defs>
              <linearGradient id="bpSkyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="rgba(255, 247, 242, 0)" />
                <stop offset="48%" stopColor="rgba(237, 190, 186, 0.38)" />
                <stop offset="100%" stopColor="rgba(216, 152, 152, 0.56)" />
              </linearGradient>
            </defs>
            <rect width="420" height="150" fill="url(#bpSkyGrad)" />
            {/* Soft clouds */}
            <ellipse cx="260" cy="110" rx="90" ry="26" fill="rgba(255,255,255,0.45)" />
            <ellipse cx="350" cy="122" rx="85" ry="24" fill="rgba(255,255,255,0.4)" />
            <ellipse cx="315" cy="95" rx="60" ry="20" fill="rgba(255,255,255,0.35)" />
            {/* Heart contrail */}
            <path
              d="M175 112 C215 112 248 92 252 62 C254 44 234 36 223 50 C212 36 192 44 194 62 C198 92 246 112 325 76"
              fill="none"
              stroke="rgba(255, 250, 246, 0.82)"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeDasharray="2 0"
            />
            {/* Tiny plane */}
            <g transform="translate(330, 68) rotate(-22)">
              <path d="M-8 0 L8 -3 L4 0 L8 3 Z" fill="#fffaf6" />
            </g>
          </svg>
        </div>

        {/* Burgundy Header */}
        <div className="bp-header">
          <div className="bp-brand">
            <svg viewBox="0 0 36 28" width="24" height="19" fill="none" aria-hidden="true">
              <path
                d="M18 24 C10 18 4 13 4 8 A5.5 5.5 0 0 1 14 5 L18 9 L22 5 A5.5 5.5 0 0 1 32 8 C32 13 26 18 18 24 Z"
                stroke="#fffaf6"
                strokeWidth="2"
              />
              <path d="M9 17 L28 6 L23 14 L20 12 Z" fill="#fffaf6" />
            </svg>
            <span className="bp-brand-name">Love Airlines</span>
          </div>
          <span className="bp-header-sep">|</span>
          <span className="bp-header-tag">ПОСАДОЧНЫЙ ТАЛОН</span>
        </div>

        {/* Body */}
        <div className="bp-body">
          {/* Passengers */}
          <div className="bp-passengers">
            <div className="bp-label-row">
              <Users size={13} />
              <span>ПАССАЖИРЫ</span>
            </div>
            <div className="bp-pax-line">
              <span>Он:</span>
              <strong>{p1}</strong>
            </div>
            <div className="bp-pax-line">
              <span>Она:</span>
              <strong>{p2}</strong>
            </div>
          </div>

          {/* Route */}
          <div className="bp-route-row">
            <div className="bp-route-col">
              <div className="bp-label-row">
                <MapPin size={13} />
                <span>ВЫЛЕТ</span>
              </div>
              <div className="bp-city-big">{cityText.toUpperCase()}</div>
              <span className="bp-airport-box">{airportCode}</span>
            </div>

            <div className="bp-flight-line" aria-hidden="true">
              <span className="bp-dashed" />
              <Plane size={18} className="bp-plane-icon" />
              <span className="bp-dashed" />
            </div>

            <div className="bp-route-col">
              <div className="bp-label-row">
                <MapPin size={13} />
                <span>ПРИБЫТИЕ</span>
              </div>
              <div className="bp-dest-big">
                ГОРОД СЧАСТЬЯ
                <br />
                И ЛЮБВИ <span className="bp-hand-heart">♡</span>
              </div>
            </div>
          </div>

          {/* Meta Grid 5 cols */}
          <div className="bp-meta-5">
            <div className="bp-meta-cell">
              <span className="bp-cell-lbl"><Plane size={11} /> РЕЙС</span>
              <strong>LOVE 001</strong>
            </div>
            <div className="bp-meta-cell">
              <span className="bp-cell-lbl"><Calendar size={11} /> ДАТА ВЫЛЕТА</span>
              <strong>Сегодня</strong>
            </div>
            <div className="bp-meta-cell">
              <span className="bp-cell-lbl"><Clock size={11} /> ПРИБЫТИЕ</span>
              <strong>Навсегда</strong>
            </div>
            <div className="bp-meta-cell">
              <span className="bp-cell-lbl">МЕСТА</span>
              <strong>1A и 1B</strong>
            </div>
            <div className="bp-meta-cell">
              <span className="bp-cell-lbl"><Sparkles size={11} /> КЛАСС</span>
              <strong>First Class</strong>
            </div>
          </div>

          {/* Bottom 2 cols */}
          <div className="bp-meta-2">
            <div className="bp-meta-cell">
              <span className="bp-cell-lbl"><Luggage size={12} /> БАГАЖ</span>
              <strong>Счастливые воспоминания</strong>
            </div>
            <div className="bp-meta-cell">
              <span className="bp-cell-lbl"><InfinityIcon size={12} /> ОБРАТНЫЙ БИЛЕТ</span>
              <strong>Не предусмотрен</strong>
            </div>
          </div>

          {/* Handwritten Quote */}
          <div className="bp-quote">
            Самое прекрасное путешествие начинается с человека, а не с места ♡
          </div>
        </div>
      </div>

      {/* Tear-off Right Stub */}
      <div className="bp-stub">
        <div className="bp-notch bp-notch-top" />
        <div className="bp-notch bp-notch-bottom" />

        <div className="bp-header bp-header-stub">
          <div className="bp-brand">
            <svg viewBox="0 0 36 28" width="20" height="16" fill="none" aria-hidden="true">
              <path
                d="M18 24 C10 18 4 13 4 8 A5.5 5.5 0 0 1 14 5 L18 9 L22 5 A5.5 5.5 0 0 1 32 8 C32 13 26 18 18 24 Z"
                stroke="#fffaf6"
                strokeWidth="2"
              />
              <path d="M9 17 L28 6 L23 14 L20 12 Z" fill="#fffaf6" />
            </svg>
            <span className="bp-brand-name" style={{ fontSize: 15 }}>Love Airlines</span>
          </div>
        </div>

        <div className="bp-stub-body">
          <div className="bp-meta-cell">
            <span className="bp-cell-lbl">РЕЙС</span>
            <strong>LOVE 001</strong>
          </div>

          <div className="bp-stub-route">
            <div className="bp-stub-dot-row">
              <span className="bp-dot-solid" />
              <strong>{cityText.toUpperCase()} ({airportCode})</strong>
            </div>
            <div className="bp-stub-vline" />
            <div className="bp-stub-dot-row">
              <span className="bp-dot-ring" />
              <strong>ГОРОД СЧАСТЬЯ И ЛЮБВИ</strong>
            </div>
          </div>

          <div className="bp-meta-cell">
            <span className="bp-cell-lbl">ПАССАЖИРЫ</span>
            <strong>{p1}</strong>
            <strong>{p2}</strong>
          </div>

          <div className="bp-stub-pair">
            <div className="bp-meta-cell">
              <span className="bp-cell-lbl">МЕСТА</span>
              <strong>1A, 1B</strong>
            </div>
            <div className="bp-meta-cell">
              <span className="bp-cell-lbl">КЛАСС</span>
              <strong>First Class</strong>
            </div>
          </div>

          <div className="bp-barcode" aria-hidden="true">
            <span className="bp-barcode-bars" />
            <span className="bp-barcode-heart">♥</span>
          </div>
        </div>
      </div>
    </div>
  );
}
