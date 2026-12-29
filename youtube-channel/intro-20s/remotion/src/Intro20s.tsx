import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

const C = {
  paper: '#fbfaf7', cream: '#fff7ed', bluePaper: '#f0f9ff',
  ink: '#12141a', dark: '#111827', orange: '#f47a20', red: '#e63946',
  yellow: '#facc15', muted: '#64748b', line: '#e2e8f0',
};
const FONT = 'NotoArabic';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ramp = (frame: number, start: number, end: number) =>
  interpolate(frame, [start, end], [0, 1], clamp);
const pop = (frame: number, fps: number, delay = 0) => spring({
  frame: Math.max(0, frame - delay), fps,
  config: {damping: 14, stiffness: 170, mass: 0.72},
});

const Arabic: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <div dir="rtl" lang="ar" style={{fontFamily: FONT, fontWeight: 800, ...style}}>{children}</div>
);

const Paper: React.FC<{children: React.ReactNode; background?: string; grid?: boolean}> = ({
  children, background = C.paper, grid = true,
}) => (
  <AbsoluteFill style={{background, overflow: 'hidden'}}>
    {grid && <AbsoluteFill style={{
      opacity: 0.42,
      backgroundImage: 'linear-gradient(to right, rgba(18,20,26,0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(18,20,26,0.055) 1px, transparent 1px)',
      backgroundSize: '42px 42px',
    }} />}
    <div style={{position: 'absolute', width: 620, height: 620, borderRadius: '50%', right: -180, top: -220, background: 'rgba(244,122,32,0.075)'}} />
    {children}
  </AbsoluteFill>
);

const Pill: React.FC<{children: React.ReactNode; style?: React.CSSProperties; color?: string; textColor?: string}> = ({
  children, style, color = C.orange, textColor = C.ink,
}) => (
  <div style={{
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    background: color, color: textColor, border: `4px solid ${C.ink}`, borderRadius: 999,
    padding: '7px 22px 10px', boxShadow: `5px 6px 0 ${C.ink}`, fontFamily: FONT, fontWeight: 800, ...style,
  }}>
    <Arabic style={{fontSize: 'inherit', lineHeight: 1.15}}>{children}</Arabic>
  </div>
);

const Character: React.FC<{
  pose?: 'pointing' | 'shock' | 'thinking'; height: number; right?: number; left?: number;
  bottom?: number; delay?: number; rotate?: number; dx?: number; dy?: number;
}> = ({pose = 'pointing', height, right, left, bottom = 25, delay = 0, rotate = 0, dx = 0, dy = 0}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = pop(frame, fps, delay);
  return <Img src={staticFile(`assets/character-${pose}.png`)} style={{
    position: 'absolute', height, width: 'auto', right, left, bottom,
    opacity: ramp(frame, delay, delay + 10),
    transform: `translate(${dx * (1 - p)}px, ${dy * (1 - p)}px) rotate(${rotate}deg) scale(${0.88 + p * 0.12})`,
    transformOrigin: 'bottom center', filter: 'drop-shadow(0 12px 0 rgba(18,20,26,0.08))',
  }} />;
};

const Wifi: React.FC<{size?: number; broken?: boolean; shake?: number}> = ({size = 190, broken = false, shake = 0}) => (
  <div style={{
    width: size, height: size, borderRadius: 38, background: '#ffffff', border: `6px solid ${C.ink}`,
    boxShadow: `10px 12px 0 ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center',
    transform: `translateX(${shake}px) rotate(${broken ? -3 : 0}deg)`,
  }}>
    <svg width={size * 0.68} height={size * 0.68} viewBox="0 0 120 120" fill="none">
      <path d="M15 47 Q60 5 105 47" stroke={C.ink} strokeWidth="8" strokeLinecap="round" />
      <path d="M29 65 Q60 34 91 65" stroke={C.ink} strokeWidth="8" strokeLinecap="round" />
      <path d="M44 82 Q60 65 76 82" stroke={C.ink} strokeWidth="8" strokeLinecap="round" />
      <circle cx="60" cy="99" r="6" fill={C.ink} />
      {broken && <g transform="rotate(-42 60 60)">
        <line x1="13" y1="60" x2="107" y2="60" stroke={C.ink} strokeWidth="17" strokeLinecap="round" />
        <line x1="13" y1="60" x2="107" y2="60" stroke={C.red} strokeWidth="10" strokeLinecap="round" />
      </g>}
    </svg>
  </div>
);

const Icon: React.FC<{type: 'phone' | 'bank' | 'plane' | 'cash'; size?: number; color?: string}> = ({type, size = 64, color = C.ink}) => {
  const common = {fill: 'none', stroke: color, strokeWidth: 5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};
  return <svg width={size} height={size} viewBox="0 0 80 80" style={{flexShrink: 0}}>
    {type === 'phone' && <g {...common}>
      <rect x="22" y="8" width="36" height="64" rx="7" /><line x1="33" y1="16" x2="47" y2="16" />
      <circle cx="40" cy="64" r="3" fill={color} stroke="none" />
      <path d="M29 39 Q40 27 51 39 M34 47 Q40 40 46 47" />
      <line x1="27" y1="29" x2="53" y2="55" stroke={C.red} strokeWidth="7" />
    </g>}
    {type === 'bank' && <g {...common}>
      <path d="M10 29 L40 12 L70 29 Z" fill={color} fillOpacity="0.08" /><line x1="10" y1="30" x2="70" y2="30" />
      <line x1="17" y1="36" x2="17" y2="59" /><line x1="32" y1="36" x2="32" y2="59" />
      <line x1="48" y1="36" x2="48" y2="59" /><line x1="63" y1="36" x2="63" y2="59" /><line x1="10" y1="66" x2="70" y2="66" />
    </g>}
    {type === 'plane' && <path d="M40 7 L47 31 L70 42 L70 49 L47 43 L45 61 L55 68 L55 73 L40 68 L25 73 L25 68 L35 61 L33 43 L10 49 L10 42 L33 31 Z" fill={color} stroke={color} strokeWidth="2" strokeLinejoin="round" />}
    {type === 'cash' && <g {...common}>
      <rect x="8" y="20" width="64" height="40" rx="6" /><circle cx="40" cy="40" r="12" />
      <line x1="16" y1="40" x2="23" y2="40" /><line x1="57" y1="40" x2="64" y2="40" />
    </g>}
  </svg>;
};

const HookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const killed = frame >= 30;
  const shake = killed && frame < 48 ? Math.sin(frame * 2.7) * 9 * (1 - (frame - 30) / 18) : 0;
  const titleIn = pop(frame, fps, 0);
  const tagIn = pop(frame, fps, 30);
  return <Paper>
    <div style={{position: 'absolute', left: 72, top: 58}}><Pill style={{fontSize: 25, transform: `scale(${0.85 + titleIn * 0.15})`}}>ماذا لو؟</Pill></div>
    <Arabic style={{
      position: 'absolute', left: 72, top: 155, width: 710, textAlign: 'right',
      fontSize: killed ? 58 : 64, lineHeight: 1.25, color: C.ink,
      transform: `translateY(${(1 - titleIn) * 28}px)`, opacity: ramp(frame, 0, 12),
    }}>{killed ? 'وفي ثانية… انقطع الإنترنت!' : 'تخيّل… كل شيء متصل'}</Arabic>
    <div style={{position: 'absolute', left: 155, top: 315}}><Wifi broken={killed} shake={shake} /></div>
    {killed && <div style={{position: 'absolute', left: 105, top: 535, transform: `scale(${tagIn})`, transformOrigin: 'center'}}>
      <Pill color={C.red} textColor="#ffffff" style={{fontSize: 25}}>لا يوجد اتصال!</Pill>
    </div>}
    <Arabic style={{position: 'absolute', left: 515, top: 375, width: 300, textAlign: 'right', fontSize: 29, lineHeight: 1.5, color: C.muted, opacity: ramp(frame, 42, 58)}}>
      الحياة بدون شبكة…<br />ثانية بثانية
    </Arabic>
    <Character pose="pointing" height={535} right={45} bottom={24} delay={4} rotate={-2} />
    <Arabic style={{position: 'absolute', left: 72, bottom: 38, fontSize: 22, color: C.muted}}>مقدمة 20 ثانية · قصة خيالية</Arabic>
  </Paper>;
};

const TitleScene: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const first = pop(frame, fps, 0);
  const second = pop(frame, fps, 12);
  const third = pop(frame, fps, 26);
  const sub = ramp(frame, 48, 66);
  return <Paper background={C.cream}>
    <div style={{position: 'absolute', top: 48, left: 0, right: 0, textAlign: 'center'}}>
      <Pill color={C.yellow} style={{fontSize: 23, transform: `scale(${0.85 + first * 0.15})`}}>تجربة خيالية · بدون أرقام حقيقية</Pill>
    </div>
    <Arabic style={{position: 'absolute', top: 133, left: 180, width: 920, textAlign: 'center', fontSize: 88, lineHeight: 1.1, color: C.ink, transform: `translateY(${(1 - first) * 30}px) scale(${0.9 + first * 0.1})`, opacity: ramp(frame, 0, 12)}}>لو اختفى</Arabic>
    <div style={{position: 'absolute', top: 250, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `scale(${0.75 + second * 0.25}) rotate(-2deg)`, opacity: ramp(frame, 12, 24)}}>
      <div style={{background: C.orange, border: `6px solid ${C.ink}`, borderRadius: 24, padding: '0 42px 12px', boxShadow: `9px 10px 0 ${C.ink}`}}>
        <Arabic style={{fontSize: 94, lineHeight: 1.1, color: C.ink}}>الإنترنت</Arabic>
      </div>
    </div>
    <Arabic style={{position: 'absolute', top: 405, left: 180, width: 920, textAlign: 'center', fontSize: 72, lineHeight: 1.2, color: C.ink, transform: `translateY(${(1 - third) * 28}px)`, opacity: ramp(frame, 26, 38)}}>من العالم الحين!</Arabic>
    <Arabic style={{position: 'absolute', bottom: 60, left: 0, right: 0, textAlign: 'center', fontSize: 31, color: C.muted, opacity: sub}}>ثانية بثانية… وش راح يصير؟</Arabic>
    <Character pose="shock" height={365} left={24} bottom={25} delay={8} rotate={-8} />
    <Img src={staticFile('assets/phone-no-signal.png')} style={{position: 'absolute', right: 55, bottom: 30, height: 285, width: 'auto', transform: 'rotate(9deg)', opacity: ramp(frame, 30, 45)}} />
  </Paper>;
};

const ImpactCard: React.FC<{type: 'phone' | 'bank' | 'plane' | 'cash'; title: string; timing: string; left: number; top: number; delay: number}> = ({type, title, timing, left, top, delay}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = pop(frame, fps, delay);
  return <div style={{
    position: 'absolute', left, top, width: 345, height: 180, background: '#ffffff', border: `5px solid ${C.ink}`,
    borderRadius: 24, boxShadow: `9px 10px 0 ${C.ink}`, padding: '18px 20px', display: 'flex', alignItems: 'center',
    gap: 18, direction: 'rtl', opacity: ramp(frame, delay, delay + 10),
    transform: `translateY(${(1 - p) * -35}px) rotate(${(1 - p) * -5}deg) scale(${0.85 + p * 0.15})`,
  }}>
    <div style={{width: 82, height: 82, borderRadius: 20, background: C.cream, display: 'flex', alignItems: 'center', justifyContent: 'center', border: `3px solid ${C.ink}`}}><Icon type={type} size={64} /></div>
    <div style={{flex: 1, textAlign: 'right'}}>
      <Arabic style={{fontSize: 25, lineHeight: 1.25, color: C.ink}}>{title}</Arabic>
      <div style={{display: 'inline-block', marginTop: 12, background: '#fee2e2', color: C.red, border: `2px solid ${C.red}`, borderRadius: 999, padding: '3px 13px 6px', fontFamily: FONT, fontSize: 17}}>{timing}</div>
    </div>
  </div>;
};

const ImpactScene: React.FC = () => {
  const frame = useCurrentFrame();
  const shake = Math.sin(frame * 0.7) * 2;
  return <Paper>
    <Arabic style={{position: 'absolute', top: 48, left: 55, width: 790, textAlign: 'right', fontSize: 43, color: C.ink}}>أول ما راح يتأثر…</Arabic>
    <div style={{position: 'absolute', left: 58, top: 105, width: 90, height: 7, borderRadius: 9, background: C.orange}} />
    <ImpactCard type="phone" title="الشاشات تتوقف" timing="ثانية واحدة" left={55} top={145} delay={0} />
    <ImpactCard type="bank" title="البنوك والدفع" timing="10 دقائق" left={420} top={145} delay={18} />
    <ImpactCard type="plane" title="الطيران وGPS" timing="ساعة واحدة" left={55} top={355} delay={36} />
    <ImpactCard type="cash" title="الكاش يصير ملك" timing="يوم كامل" left={420} top={355} delay={54} />
    <Character pose="shock" height={440} right={35} bottom={25} delay={4} rotate={shake} />
    <Arabic style={{position: 'absolute', right: 80, bottom: 36, width: 250, textAlign: 'center', fontSize: 25, color: C.red, transform: `rotate(${shake}deg)`}}>والقائمة… طويلة!</Arabic>
  </Paper>;
};

const Clock: React.FC<{size?: number; rotation?: number}> = ({size = 180, rotation = 0}) => (
  <div style={{width: size, height: size, position: 'relative'}}><svg width={size} height={size} viewBox="0 0 160 160">
    <circle cx="80" cy="80" r="70" fill={C.orange} stroke={C.ink} strokeWidth="7" />
    {Array.from({length: 12}).map((_, i) => {
      const a = i * Math.PI / 6;
      return <line key={i} x1={80 + Math.sin(a) * 53} y1={80 - Math.cos(a) * 53} x2={80 + Math.sin(a) * 61} y2={80 - Math.cos(a) * 61} stroke={C.ink} strokeWidth="4" strokeLinecap="round" />;
    })}
    <g transform={`rotate(${rotation} 80 80)`}><line x1="80" y1="80" x2="80" y2="35" stroke={C.ink} strokeWidth="7" strokeLinecap="round" /><line x1="80" y1="80" x2="112" y2="98" stroke={C.ink} strokeWidth="7" strokeLinecap="round" /></g>
    <circle cx="80" cy="80" r="7" fill={C.ink} />
  </svg></div>
);

const CounterScene: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = pop(frame, fps, 0);
  const days = Math.min(7, 1 + Math.floor(frame / 18));
  return <Paper background={C.bluePaper}>
    <div style={{position: 'absolute', left: 70, top: 62}}><Pill color={C.yellow} style={{fontSize: 24}}>السؤال الكبير</Pill></div>
    <Arabic style={{position: 'absolute', left: 72, top: 145, width: 650, textAlign: 'right', fontSize: 91, lineHeight: 1.15, color: C.ink, transform: `translateY(${(1 - p) * 25}px)`}}>كم يوم</Arabic>
    <Arabic style={{position: 'absolute', left: 72, top: 265, width: 650, textAlign: 'right', fontSize: 91, lineHeight: 1.15, color: C.orange}}>بتصمد؟</Arabic>
    <div style={{position: 'absolute', left: 75, top: 390, width: 560, height: 30, background: C.orange, borderRadius: 20}} />
    <div style={{position: 'absolute', left: 75, top: 455, width: 590, height: 125, borderRadius: 24, background: C.dark, border: `5px solid ${C.ink}`, boxShadow: `8px 9px 0 ${C.orange}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 30px', direction: 'ltr'}}>
      <div style={{fontFamily: 'monospace', fontSize: 50, color: C.yellow, letterSpacing: 2}}>{String(days).padStart(2, '0')}<span style={{fontSize: 30}}> يوم</span></div>
      <Arabic style={{fontSize: 25, color: '#ffffff', direction: 'rtl'}}>العدّاد بدأ…</Arabic>
    </div>
    <div style={{position: 'absolute', left: 600, top: 115}}><Clock size={175} rotation={frame * 3} /></div>
    <Arabic style={{position: 'absolute', left: 75, bottom: 45, width: 680, fontSize: 27, color: C.muted}}>ثانية… دقيقة… يوم… والعدّاد ما توقف</Arabic>
    <Character pose="thinking" height={535} right={45} bottom={25} delay={8} rotate={2} />
  </Paper>;
};

const OutroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = pop(frame, fps, 0);
  const cta = pop(frame, fps, 40);
  return <Paper>
    <div style={{position: 'absolute', inset: 24, border: `5px solid ${C.orange}`, borderRadius: 32, pointerEvents: 'none'}} />
    <div style={{position: 'absolute', left: 72, top: 62}}><Pill color={C.orange} style={{fontSize: 24, transform: `scale(${0.85 + p * 0.15})`}}>الخلاصة… بعد 20 ثانية</Pill></div>
    <Arabic style={{position: 'absolute', left: 72, top: 165, width: 760, textAlign: 'right', fontSize: 82, lineHeight: 1.18, color: C.ink, transform: `translateY(${(1 - p) * 28}px)`}}>كم يوم <span style={{color: C.orange}}>بتصمد؟</span></Arabic>
    <Arabic style={{position: 'absolute', left: 72, top: 285, width: 720, textAlign: 'right', fontSize: 60, color: C.ink}}>بدون إنترنت؟</Arabic>
    <Arabic style={{position: 'absolute', left: 72, top: 390, width: 660, textAlign: 'right', fontSize: 31, lineHeight: 1.5, color: C.muted}}>الجواب راح يكون مفاجئ…<br />وثّق معي الرحلة!</Arabic>
    <div style={{position: 'absolute', left: 72, bottom: 65, transform: `scale(${cta})`, transformOrigin: 'left center'}}><Pill color={C.orange} style={{fontSize: 28}}>تابع لمعرفة الجواب</Pill></div>
    <Character pose="pointing" height={520} right={45} bottom={30} delay={6} rotate={-2} />
    <Img src={staticFile('assets/bank-card.png')} style={{position: 'absolute', right: 320, bottom: 40, width: 190, transform: 'rotate(10deg)', opacity: ramp(frame, 25, 40)}} />
  </Paper>;
};

const Progress: React.FC = () => {
  const frame = useCurrentFrame();
  return <>
    <div style={{position: 'absolute', left: 18, top: 16, zIndex: 100, background: 'rgba(18,20,26,0.88)', color: '#ffffff', borderRadius: 999, padding: '5px 13px', fontFamily: 'monospace', fontSize: 15, direction: 'ltr'}}>{`${(frame / 30).toFixed(1).padStart(4, '0')} / 20.0`}</div>
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 10, background: C.line, zIndex: 100}}><div style={{height: '100%', width: `${(frame / 600) * 100}%`, background: C.orange}} /></div>
  </>;
};

export const Intro20s: React.FC = () => <AbsoluteFill style={{background: C.paper, fontFamily: FONT, direction: 'rtl'}}>
  <Audio src={staticFile('intro-sfx.wav')} />
  <Sequence from={0} durationInFrames={90} name="01 · انقطاع الشبكة"><HookScene /></Sequence>
  <Sequence from={90} durationInFrames={120} name="02 · عنوان الفكرة"><TitleScene /></Sequence>
  <Sequence from={210} durationInFrames={150} name="03 · تأثيرات الحياة"><ImpactScene /></Sequence>
  <Sequence from={360} durationInFrames={120} name="04 · عدّاد الأيام"><CounterScene /></Sequence>
  <Sequence from={480} durationInFrames={120} name="05 · سؤال final"><OutroScene /></Sequence>
  <Progress />
</AbsoluteFill>;
