import React, { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Dices, RefreshCw, Sparkles, Ticket } from 'lucide-react';

const WHEEL_COLORS = [
  '#EBD5CE',
  '#F5E8DD',
  '#DDE6DF',
  '#EEDBC4',
  '#E5D4DE',
  '#F2DFCE',
  '#D9E2E8',
  '#EAD6C8',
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
                    fill={WHEEL_COLORS[i % WHEEL_COLORS.length]}
                    stroke="#FFFDF9"
                    strokeWidth="2"
                  />
                  <text
                    x="150"
                    y="150"
                    fill="#251519"
                    fontSize="10.5"
                    fontWeight="700"
                    fontFamily="Manrope, sans-serif"
                    textAnchor="end"
                    transform={`rotate(${midAngle + 180} 150 150) translate(-22, 4)`}
                  >
                    {item.title.length > 18 ? `${item.title.slice(0, 17)}…` : item.title}
                  </text>
                </g>
              );
            })}
            <circle cx="150" cy="150" r="22" fill="#6b2433" stroke="#FFFDF9" strokeWidth="4" />
            <text
              x="150"
              y="155"
              textAnchor="middle"
              fill="#FFFDF9"
              fontSize="14"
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
