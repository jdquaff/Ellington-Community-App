import type { Sky } from '../lib/weather';

const SUN = '#e8a93b';
const CLOUD = '#b9c3cc';
const CLOUD_DARK = '#8e9aa6';
const RAIN = '#4f86b0';

function Sun({ cx = 24, cy = 24, r = 8 }: { cx?: number; cy?: number; r?: number }) {
  const rays = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4;
    return (
      <line
        key={i}
        x1={cx + Math.cos(a) * (r + 4)}
        y1={cy + Math.sin(a) * (r + 4)}
        x2={cx + Math.cos(a) * (r + 8)}
        y2={cy + Math.sin(a) * (r + 8)}
        stroke={SUN}
        strokeWidth="3"
        strokeLinecap="round"
      />
    );
  });
  return (
    <g>
      {rays}
      <circle cx={cx} cy={cy} r={r} fill={SUN} />
    </g>
  );
}

function Moon({ x = 0, y = 0 }) {
  return <path transform={`translate(${x} ${y})`} d="M30 10a14 14 0 1 0 8 25A12 12 0 0 1 30 10z" fill="#c9b98a" />;
}

function Cloud({ x = 0, y = 0, color = CLOUD }) {
  return (
    <path
      transform={`translate(${x} ${y})`}
      d="M14 40h22a8 8 0 0 0 0-16 11 11 0 0 0-21-2 7 7 0 0 0-1 18z"
      fill={color}
    />
  );
}

export function SkyIcon({ sky, size = 44, title }: { sky: Sky; size?: number; title?: string }) {
  let art;
  switch (sky) {
    case 'sun':
      art = <Sun />;
      break;
    case 'moon':
      art = <Moon />;
      break;
    case 'partly-day':
      art = (
        <>
          <Sun cx={18} cy={18} r={7} />
          <Cloud x={6} y={4} />
        </>
      );
      break;
    case 'partly-night':
      art = (
        <>
          <Moon x={-8} y={-4} />
          <Cloud x={6} y={4} />
        </>
      );
      break;
    case 'cloud':
      art = (
        <>
          <Cloud x={-6} y={-6} color={CLOUD_DARK} />
          <Cloud x={2} y={0} />
        </>
      );
      break;
    case 'rain':
    case 'storm':
      art = (
        <>
          <Cloud y={-6} color={sky === 'storm' ? CLOUD_DARK : CLOUD} />
          {sky === 'storm' ? (
            <path d="M24 34l-5 8h5l-3 6 8-10h-5l3-4z" fill={SUN} />
          ) : (
            [16, 24, 32].map((x) => <line key={x} x1={x} y1={38} x2={x - 3} y2={45} stroke={RAIN} strokeWidth="3" strokeLinecap="round" />)
          )}
        </>
      );
      break;
    case 'snow':
      art = (
        <>
          <Cloud y={-6} />
          {[15, 24, 33].map((x, i) => (
            <circle key={x} cx={x} cy={i % 2 ? 44 : 40} r="2.6" fill="#7fa7c6" />
          ))}
        </>
      );
      break;
    case 'fog':
      art = (
        <>
          <Cloud y={-8} />
          {[36, 42].map((y) => (
            <line key={y} x1="8" y1={y} x2="40" y2={y} stroke={CLOUD_DARK} strokeWidth="3" strokeLinecap="round" />
          ))}
        </>
      );
      break;
    case 'wind':
      art = (
        <path
          d="M6 18h22a5 5 0 1 0-5-5M6 26h30a5 5 0 1 1-5 5M6 34h14"
          fill="none"
          stroke={CLOUD_DARK}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      );
      break;
  }
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label={title ?? sky}>
      {art}
    </svg>
  );
}
