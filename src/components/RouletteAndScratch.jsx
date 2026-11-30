import React, { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Dices, RefreshCw, Sparkles, Ticket } from 'lucide-react';

const WHEEL_GRADIENTS = [
  ['#FF6B9A', '#E03E73'], // Яркий розовый
  ['#FF926B', '#F06343'], // Коралловый закат
  ['#FFC04D', '#EB8C28'], // Солнечный янтарь
  ['#4FD1A5', '#28A67D'], // Мятный изумруд
  ['#6BA4FF', '#4576E6'], // Небесный синий
  ['#A97BFF', '#7E4EE0'], // Лавандовый аметист
  ['#F263B5', '#C7388A'], // Ягодная фуксия
  ['#FF7A7A', '#DB4B5E'], // Малиновый рассвет
];

export default function RouletteAndScratch({
  dates,
  config,
  onSelectForTicket,
  onEditSecret,
}) {
  const wheelItems = dates.slice(0, 8);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState(null);

  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const [scratchedPct, setScratchedPct] = useState(0);

  const spinWheel = () => {
    if (spinning || wheelItems.length === 0) return;
    setSpinning(true);
    setWinner(null);
    const chosenIdx = Math.floor(Math.random() * wheelItems.length);
    const segAngle = 360 / wheelItems.length;
    const targetSegmentCenter = chosenIdx * segAngle + segAngle / 2;
    const extraSpins = 360 * 5;
    const nextRotation = rotation - (rotation % 360) + extraSpins + (360 - targetSegmentCenter);
    setRotation(nextRotation);

    setTimeout(() => {
      setSpinning(false);
      setWinner(wheelItems[chosenIdx]);
      confetti({
        particleCount: 55,
        spread: 65,
        origin: { y: 0.6 },
        colors: ['#6b2433', '#c86d5b', '#c99449', '#52735e'],
      });
    }, 4300);
  };

  const initScratchCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(rect.width, 300) * dpr;
    canvas.height = Math.max(rect.height, 220) * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const w = Math.max(rect.width, 300);
    const h = Math.max(rect.height, 220);

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#D9B2A3');
    grad.addColorStop(0.5, '#C88D7F');
    grad.addColorStop(1, '#B36E66');
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Delicate foil speckles
    ctx.fillStyle = 'rgba(255, 250, 245, 0.28)';
    for (let i = 0; i < 60; i += 1) {
      const x = (i * 53) % w;
      const y = (i * 37) % h;
      ctx.beginPath();
      ctx.arc(x, y, (i % 3) + 1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#FFFDF9';
    ctx.font = '600 18px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Секретный конверт для тебя', w / 2, h / 2 - 8);
    ctx.font = '500 13px "Manrope", sans-serif';
    ctx.fillStyle = 'rgba(255, 253, 249, 0.9)';
    ctx.fillText('Потри экран пальцем или мышкой ✨', w / 2, h / 2 + 18);
    setScratchedPct(0);
  };

  useEffect(() => {
    initScratchCanvas();
  }, [config.secretMessage, config.secretBonus]);

  const scratchAt = (clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const checkScratched = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let transparent = 0;
    const step = 32;
    let total = 0;
    for (let i = 3; i < data.length; i += 4 * step) {
      total += 1;
      if (data[i] < 40) transparent += 1;
    }
    const pct = total ? Math.round((transparent / total) * 100) : 0;
    setScratchedPct(pct);
    if (pct > 55 && scratchedPct <= 55) {
      confetti({
        particleCount: 45,
        spread: 60,
        origin: { y: 0.7 },
      });
    }
  };

  const sliceAngle = wheelItems.length ? 360 / wheelItems.length : 360;

  return (
    <div className="surprise-grid">
      {/* Roulette Wheel */}
      <section className="panel-card">
        <div className="hero-kicker" style={{ marginBottom: 6 }}>
          <Dices size={14} /> Когда хочется довериться случаю
        </div>
        <h2 className="section-heading" style={{ fontSize: 30 }}>
          Колесо свиданий
        </h2>
        <p className="section-sub">
          Берёт идеи из текущей подборки ({wheelItems.length} вариантов). Крутим, и куда попадёт стрелка — туда и идём!
        </p>

        <div className="wheel-stage">
          <div className="wheel-pointer" />
          <svg
            viewBox="0 0 300 300"
            className="wheel-svg"
            style={{ transform: `rotate(${rotation}deg)` }}
          >
            <defs>
              {WHEEL_GRADIENTS.map(([c1, c2], idx) => (
                <linearGradient key={idx} id={`wheel-grad-${idx}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={c1} />
                  <stop offset="100%" stopColor={c2} />
                </linearGradient>
              ))}
              <radialGradient id="wheel-sheen" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="rgba(255,255,255,0.28)" />
                <stop offset="65%" stopColor="rgba(255,255,255,0.04)" />
                <stop offset="100%" stopColor="rgba(60,15,28,0.12)" />
              </radialGradient>
            </defs>

            {wheelItems.map((item, i) => {
              const startAngle = (i * sliceAngle - 90) * (Math.PI / 180);
              const endAngle = ((i + 1) * sliceAngle - 90) * (Math.PI / 180);
              const x1 = 150 + 146 * Math.cos(startAngle);
              const y1 = 150 + 146 * Math.sin(startAngle);
              const x2 = 150 + 146 * Math.cos(endAngle);
              const y2 = 150 + 146 * Math.sin(endAngle);
              const largeArc = sliceAngle > 180 ? 1 : 0;
              const midAngle = (i + 0.5) * sliceAngle - 90;

              return (
                <g key={item.id}>
                  <path
                    d={`M150,150 L${x1},${y1} A146,146 0 ${largeArc},1 ${x2},${y2} Z`}
                    fill={`url(#wheel-grad-${i % WHEEL_GRADIENTS.length})`}
                    stroke="rgba(255, 255, 255, 0.85)"
                    strokeWidth="2.2"
                  />
                  <text
                    x="150"
                    y="150"
                    fill="#FFFFFF"
                    fontSize="9.2"
                    fontWeight="700"
                    fontFamily="Manrope, sans-serif"
                    textAnchor="start"
                    style={{ textShadow: '0 1px 2px rgba(40, 10, 20, 0.32)' }}
                    transform={`rotate(${midAngle} 150 150) translate(33, 3.5)`}
                  >
                    {item.title.length > 15 ? `${item.title.slice(0, 14)}…` : item.title}
                  </text>
                </g>
              );
            })}

            {/* Glossy glass overlay + pearl rim lights */}
            <circle cx="150" cy="150" r="146" fill="url(#wheel-sheen)" pointerEvents="none" />
            <circle cx="150" cy="150" r="142" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" />
            {Array.from({ length: 16 }).map((_, idx) => {
              const angle = (idx * 22.5 * Math.PI) / 180;
              const px = 150 + 140 * Math.cos(angle);
              const py = 150 + 140 * Math.sin(angle);
              return (
                <circle
                  key={idx}
                  cx={px}
                  cy={py}
                  r="2.4"
                  fill="#FFFFFF"
                  opacity={idx % 2 === 0 ? 0.95 : 0.65}
                />
              );
            })}

            <circle cx="150" cy="150" r="25" fill="#7a213b" stroke="#FFFFFF" strokeWidth="4" />
            <circle cx="150" cy="150" r="21" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
            <text
              x="150"
              y="156"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="16"
              fontFamily="Cormorant Garamond, serif"
            >
              ♥
            </text>
          </svg>

          <button
            type="button"
            className="btn-primary"
            disabled={spinning || wheelItems.length === 0}
            onClick={spinWheel}
          >
            <Sparkles size={16} />
            {spinning ? 'Судьба выбирает…' : 'Крутить колесо'}
          </button>

          {winner && (
            <div className="status-box winner-glass-box" style={{ width: '100%' }}>
              <div style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#c86d5b', fontWeight: 700 }}>
                Выпало свидание
              </div>
              <div style={{ fontFamily: 'var(--font-serif)', fontSize: 24, fontWeight: 600, margin: '4px 0 6px' }}>
                {winner.title}
              </div>
              <div style={{ fontSize: 13.5, marginBottom: 12 }}>{winner.subtitle}</div>
              <button
                type="button"
                className="btn-primary"
                style={{ padding: '9px 16px', fontSize: 13 }}
                onClick={() => onSelectForTicket(winner)}
              >
                <Ticket size={15} />
                Оформить приглашение
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Scratch-Off Secret Card */}
      <section className="panel-card">
        <div className="hero-kicker" style={{ marginBottom: 6 }}>
          <Sparkles size={14} /> Маленький сюрприз
        </div>
        <h2 className="section-heading" style={{ fontSize: 30 }}>
          Скретч-открытка
        </h2>
        <p className="section-sub">
          Напиши своё личное послание или купон — а когда она откроет сайт, сможет стереть защитный слой и прочитать.
        </p>

        <div className="scratch-wrapper">
          <div style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.14em', color: '#c86d5b', fontWeight: 700 }}>
            Для: {config.partner2Name}
          </div>
          <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: 27, margin: '8px 0 10px', lineHeight: 1.2 }}>
            {config.secretBonus}
          </h3>
          <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.6, color: 'var(--ink-secondary)', maxWidth: 360 }}>
            {config.secretMessage}
          </p>

          {scratchedPct < 75 && (
            <canvas
              ref={canvasRef}
              className="scratch-canvas"
              onPointerDown={(e) => {
                drawingRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                scratchAt(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (!drawingRef.current) return;
                scratchAt(e.clientX, e.clientY);
              }}
              onPointerUp={() => {
                drawingRef.current = false;
                checkScratched();
              }}
            />
          )}
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
          <button type="button" className="btn-secondary" onClick={initScratchCanvas}>
            <RefreshCw size={15} />
            Снова покрыть фольгой
          </button>
          <button type="button" className="btn-secondary" onClick={onEditSecret}>
            Изменить текст послания
          </button>
        </div>
      </section>
    </div>
  );
}
