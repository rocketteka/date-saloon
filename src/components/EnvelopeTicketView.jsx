import React, { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Heart, Sparkles } from 'lucide-react';

const REQUIRED_TAPS = 10;

export function encodeTicketPayload(data) {
  try {
    const json = JSON.stringify(data);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    bytes.forEach((b) => {
      bin += String.fromCharCode(b);
    });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch {
    return '';
  }
}

export function decodeTicketPayload(hashStr) {
  if (!hashStr) return null;
  const match = hashStr.match(/ticket=([A-Za-z0-9\-_]+)/);
  if (!match) return null;
  try {
    const b64 = match[1].replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
    const bin = atob(b64 + pad);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object' || !parsed.title) return null;
    return parsed;
  } catch {
    return null;
  }
}

export default function EnvelopeTicketView({ ticket }) {
  const [taps, setTaps] = useState(0);
  const [stage, setStage] = useState('sealed'); // sealed | opening | revealed
  const [shakeKey, setShakeKey] = useState(0);
  const decayTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (decayTimerRef.current) clearTimeout(decayTimerRef.current);
    };
  }, []);

  const fireConfetti = () => {
    const colors = ['#7a213b', '#d45d79', '#ff9ec2', '#f5b841', '#ffffff'];
    confetti({
      particleCount: 95,
      spread: 85,
      startVelocity: 42,
      origin: { y: 0.58 },
      colors,
    });
    setTimeout(() => {
      confetti({
        particleCount: 55,
        angle: 60,
        spread: 60,
        origin: { x: 0.15, y: 0.65 },
        colors,
      });
      confetti({
        particleCount: 55,
        angle: 120,
        spread: 60,
        origin: { x: 0.85, y: 0.65 },
        colors,
      });
    }, 180);
  };

  const handleTapEnvelope = () => {
    if (stage !== 'sealed') return;

    if (decayTimerRef.current) clearTimeout(decayTimerRef.current);

    const nextTaps = taps + 1;
    setTaps(nextTaps);
    setShakeKey((k) => k + 1);

    if (nextTaps >= REQUIRED_TAPS) {
      setStage('opening');
      fireConfetti();
      setTimeout(() => {
        setStage('revealed');
      }, 420);
      return;
    }

    // If user stops tapping for 2.6s, gently reset so it stays a fast-tap challenge
    decayTimerRef.current = setTimeout(() => {
      setTaps(0);
    }, 2600);
  };

  const progressPct = Math.min(100, Math.round((taps / REQUIRED_TAPS) * 100));
  const remaining = Math.max(0, REQUIRED_TAPS - taps);

  return (
    <div className="env-page">
      <div className="grain-overlay" />

      {stage !== 'revealed' ? (
        <div className="env-stage-wrap">
          <div className="env-kicker">
            <Sparkles size={14} />
            <span>Для {ticket.p2 || 'тебя'} от {ticket.p1 || 'меня'}</span>
          </div>

          <h1 className="env-heading">Тебе пришло приглашение</h1>
          <p className="env-sub">
            {taps === 0
              ? 'Тапай быстро по конверту 10 раз, чтобы открыть письмо'
              : `Ещё ${remaining} ${remaining === 1 ? 'раз' : remaining < 5 ? 'раза' : 'раз'} — быстрее!`}
          </p>

          <button
            type="button"
            className={`env-envelope-btn ${stage === 'opening' ? 'is-opening' : ''}`}
            onClick={handleTapEnvelope}
            aria-label="Открыть конверт"
          >
            <div
              key={shakeKey}
              className={`env-envelope ${taps > 0 && stage === 'sealed' ? 'env-shake' : ''}`}
              style={{
                transform: `scale(${1 + taps * 0.014})`,
              }}
            >
              <div className="env-back" />
              <div className="env-letter-peek">
                <span>ASYLA · INVITATION</span>
              </div>
              <div className="env-flap" />
              <div className="env-front" />
              <div className="env-wax-seal">
                <Heart size={24} fill="#fff" color="#fff" />
              </div>
            </div>
          </button>

          <div className="env-progress-wrap">
            <div className="env-progress-track">
              <div className="env-progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
            <span className="env-progress-count">
              {taps} / {REQUIRED_TAPS}
            </span>
          </div>
        </div>
      ) : (
        <div className="env-revealed-wrap">
          <div className="env-letter-spin-in">
            <div className="ticket-card env-ticket-final">
              <div className="ticket-top">
                <span>Invitation · Asyla</span>
                <span>
                  {ticket.p1 || 'Партнёр 1'} ♥ {ticket.p2 || 'Партнёр 2'}
                </span>
              </div>
              <h2 className="ticket-title">{ticket.title}</h2>
              {ticket.subtitle && (
                <p className="env-ticket-subtitle">{ticket.subtitle}</p>
              )}
              <div className="ticket-grid">
                <div>
                  <span>Когда</span>
                  <strong>{ticket.when || '—'}</strong>
                </div>
                <div>
                  <span>Где</span>
                  <strong>{ticket.place || '—'}</strong>
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <span>Дресс-код / заметка</span>
                  <strong>{ticket.note || '—'}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
