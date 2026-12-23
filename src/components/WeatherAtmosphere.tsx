import { useEffect, useRef } from 'react';
import type { WeatherTheme } from '../types/weather';

interface WeatherAtmosphereProps {
  theme: WeatherTheme;
  enabled: boolean;
}

export function WeatherAtmosphere({ theme, enabled }: WeatherAtmosphereProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const isRain = theme === 'rain' || theme === 'thunderstorm';
    const isSnow = theme === 'snow';
    const isNight = theme === 'night';
    const isSunny = theme === 'sunny';
    const isCloudy = theme === 'cloudy';

    const count =
      theme === 'thunderstorm'
        ? 145
        : isRain
          ? 125
          : isSnow
            ? 95
            : isNight
              ? 120
              : isSunny
                ? 48
                : 32;

    const particles = Array.from({ length: count }, (_, i) => {
      const depth = 0.4 + Math.random() * 0.85;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        len: (14 + Math.random() * 20) * depth,
        r: isSnow
          ? (1.4 + Math.random() * 3.4) * depth
          : isNight
            ? 0.6 + Math.random() * 2.0
            : isSunny
              ? 2 + Math.random() * 5.2
              : 1.5 + Math.random() * 2.5,
        vx: isRain
          ? (-1.8 - Math.random() * 1.4) * depth
          : isSnow
            ? -0.35 + Math.random() * 0.7
            : isCloudy
              ? 0.18 + Math.random() * 0.28
              : (Math.random() - 0.5) * 0.3,
        vy: isRain
          ? (10 + Math.random() * 8) * depth
          : isSnow
            ? (0.7 + Math.random() * 1.6) * depth
            : isSunny
              ? -0.22 - Math.random() * 0.36
              : (Math.random() - 0.5) * 0.12,
        alpha: isNight ? 0.3 + Math.random() * 0.7 : 0.26 + Math.random() * 0.58,
        phase: Math.random() * Math.PI * 2,
        depth,
        foreground: i % 3 === 0,
      };
    });

    const ripples: Array<{ x: number; y: number; r: number; maxR: number; a: number }> = [];
    let shootingStar: { x: number; y: number; vx: number; vy: number; life: number } | null = null;
    let tick = 0;

    const draw = () => {
      tick += 0.016;
      ctx.clearRect(0, 0, width, height);

      if (isRain) {
        // Two-depth angled rain streaks
        ctx.lineCap = 'round';
        // Background streaks
        ctx.lineWidth = 1.1;
        ctx.strokeStyle =
          theme === 'thunderstorm'
            ? 'rgba(165, 180, 252, 0.32)'
            : 'rgba(125, 211, 252, 0.34)';
        ctx.beginPath();
        for (const p of particles) {
          if (p.foreground) continue;
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * 1.6, p.y + p.len);
        }
        ctx.stroke();

        // Foreground bright streaks
        ctx.lineWidth = 1.65;
        ctx.strokeStyle =
          theme === 'thunderstorm'
            ? 'rgba(216, 224, 255, 0.58)'
            : 'rgba(186, 230, 253, 0.58)';
        ctx.beginPath();
        for (const p of particles) {
          if (!p.foreground) continue;
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * 1.8, p.y + p.len * 1.15);
        }
        ctx.stroke();

        for (const p of particles) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.y > height) {
            if (Math.random() < 0.22 && ripples.length < 24) {
              ripples.push({
                x: p.x,
                y: height - 16 - Math.random() * 110,
                r: 2,
                maxR: 20 + Math.random() * 26,
                a: 0.48,
              });
            }
            p.y = -24;
            p.x = Math.random() * (width + 140);
          }
          if (p.x < -30) p.x = width + 20;
        }

        // Expanding water ripples near the bottom
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.r += 0.72;
          rp.a *= 0.955;
          ctx.strokeStyle =
            theme === 'thunderstorm'
              ? `rgba(196, 181, 253, ${rp.a.toFixed(3)})`
              : `rgba(56, 189, 248, ${rp.a.toFixed(3)})`;
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.ellipse(rp.x, rp.y, rp.r * 2, rp.r * 0.48, 0, 0, Math.PI * 2);
          ctx.stroke();
          if (rp.r >= rp.maxR || rp.a < 0.02) ripples.splice(i, 1);
        }
      } else if (isSnow) {
        for (const p of particles) {
          p.x += p.vx + Math.sin(tick * 1.15 + p.phase) * 0.55;
          p.y += p.vy;
          if (p.y > height + 12) {
            p.y = -12;
            p.x = Math.random() * width;
          }
          if (p.x > width + 12) p.x = -12;
          if (p.x < -12) p.x = width + 12;

          ctx.fillStyle = `rgba(240, 249, 255, ${(p.alpha * 0.92).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();

          if (p.foreground && p.r > 2.4) {
            ctx.fillStyle = `rgba(186, 230, 253, ${(p.alpha * 0.25).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * 2.1, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (isNight) {
        // Crisp twinkling stars
        for (const p of particles) {
          const twinkle = 0.25 + 0.75 * Math.abs(Math.sin(tick * 1.35 + p.phase));
          ctx.fillStyle = `rgba(235, 241, 255, ${(p.alpha * twinkle).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          if (p.foreground && p.r > 1.7) {
            ctx.fillStyle = `rgba(165, 180, 252, ${(p.alpha * twinkle * 0.28).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * 2.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Occasional gentle shooting star
        if (!shootingStar && Math.random() < 0.0025) {
          shootingStar = {
            x: Math.random() * width * 0.65,
            y: Math.random() * height * 0.3,
            vx: 9,
            vy: 4.2,
            life: 1,
          };
        }
        if (shootingStar) {
          const s = shootingStar;
          const grad = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 11, s.y - s.vy * 11);
          grad.addColorStop(0, `rgba(248, 250, 252, ${s.life.toFixed(3)})`);
          grad.addColorStop(1, 'rgba(165, 180, 252, 0)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(s.x - s.vx * 11, s.y - s.vy * 11);
          ctx.stroke();
          s.x += s.vx;
          s.y += s.vy;
          s.life -= 0.025;
          if (s.life <= 0) shootingStar = null;
        }
      } else if (isSunny) {
        // Warm glowing floating dust/bokeh particles
        for (const p of particles) {
          p.x += p.vx + Math.sin(tick * 0.9 + p.phase) * 0.32;
          p.y += p.vy;
          if (p.y < -20) {
            p.y = height + 20;
            p.x = Math.random() * width;
          }
          if (p.x < -20) p.x = width + 20;
          if (p.x > width + 20) p.x = -20;

          const shimmer = 0.65 + 0.35 * Math.sin(tick * 1.4 + p.phase);
          ctx.fillStyle = `rgba(254, 240, 138, ${(p.alpha * 0.52 * shimmer).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgba(251, 146, 60, ${(p.alpha * 0.16 * shimmer).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (isCloudy) {
        // Soft floating atmospheric mist motes complementing CSS drifting cloud banks
        for (const p of particles) {
          p.x += p.vx;
          p.y += p.vy + Math.sin(tick * 0.6 + p.phase) * 0.08;
          if (p.x > width + 30) p.x = -30;
          if (p.y < -20) p.y = height + 20;
          if (p.y > height + 20) p.y = -20;

          ctx.fillStyle = `rgba(226, 232, 240, ${(p.alpha * 0.28).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, [theme, enabled]);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
      data-testid={`atmosphere-${theme}`}
    >
      {/* Dynamic CSS weather layers */}
      {theme === 'sunny' && enabled && (
        <>
          <div className="sun-orb" />
          <div className="sun-rays-ring" />
          <div className="sun-shafts" />
        </>
      )}

      {(theme === 'rain' || theme === 'thunderstorm') && enabled && (
        <>
          <div
            className={`cloud-bank cloud-bank-1 ${
              theme === 'thunderstorm' ? 'cloud-storm' : 'cloud-rain'
            }`}
          />
          <div
            className={`cloud-bank cloud-bank-2 ${
              theme === 'thunderstorm' ? 'cloud-storm' : 'cloud-rain'
            }`}
          />
          <div
            className={`cloud-bank cloud-bank-3 ${
              theme === 'thunderstorm' ? 'cloud-storm' : 'cloud-rain'
            }`}
          />
        </>
      )}

      {theme === 'cloudy' && enabled && (
        <>
          <div className="cloud-bank cloud-bank-1 cloud-soft" />
          <div className="cloud-bank cloud-bank-2 cloud-soft" />
          <div className="cloud-bank cloud-bank-3 cloud-soft" />
          <div className="cloud-bank cloud-bank-4 cloud-soft" />
        </>
      )}

      {theme === 'thunderstorm' && enabled && (
        <>
          <div className="lightning-overlay" />
          <svg
            className="lightning-bolt-svg"
            viewBox="0 0 180 340"
            fill="none"
            preserveAspectRatio="xMidYMin meet"
          >
            <path
              d="M104 0 L68 122 L106 122 L54 252 L82 252 L42 340"
              stroke="rgba(224,242,254,0.92)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M84 122 L124 196 L110 196 L132 248"
              stroke="rgba(196,181,253,0.72)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        </>
      )}

      {theme === 'snow' && enabled && (
        <>
          <div className="frost-vignette" />
          <div className="cloud-bank cloud-bank-1 cloud-frost" />
          <div className="cloud-bank cloud-bank-2 cloud-frost" />
        </>
      )}

      {theme === 'night' && enabled && (
        <>
          <div className="aurora-ribbon" />
          <div className="aurora-ribbon aurora-ribbon-2" />
          <div className="night-moon" />
        </>
      )}

      {enabled && <canvas ref={canvasRef} className="h-full w-full" />}
    </div>
  );
}
