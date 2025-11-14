
import React, { useState, useRef, useEffect, useCallback } from 'react';

// --- TYPES ---
type KnobColors = {
  stop1: string;
  stop2: string;
  stop3: string;
};

type LedEffect = 'static' | 'vu' | 'scanner' | 'chaseUp' | 'chaseDown' | 'rainbowWave' | 'zigzagRed' | 'zigzagGreen' | 'zigzagBlue' | 'zigzagPurple' | 'snakeRed' | 'snakeGreen' | 'snakeBlue' | 'snakeYellow' | 'snakeMulti' | 'twinkle' | 'cycleAll';

type SnakeSegment = { row: number; col: number };
type SnakeState = {
  segments: SnakeSegment[];
  direction: 'UP' | 'DOWN';
};

interface RotaryKnobProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  colors: KnobColors;
  minMaxLabels?: boolean;
  dbLabels?: boolean;
  effectType?: LedEffect;
  audioLevel?: number;
  textColor?: string;
  knobIndex?: number;
  channelIndex?: number;
  effectFrame?: number;
  snakeSegments?: SnakeSegment[];
}

// --- SVG ICONS ---
const TarampsLogo: React.FC = () => (
  <svg width="80" height="24" viewBox="0 0 230 60" className="ml-1">
    <path d="M0 0 H 230 V 60 H 0 Z" fill="none"/>
    <path d="M42 9C50.2843 9 57 15.7157 57 24C57 32.2843 50.2843 39 42 39C33.7157 39 27 32.2843 27 24C27 15.7157 33.7157 9 42 9Z" stroke="#D32529" strokeWidth="4"/>
    <path d="M15 24H69" stroke="#D32529" strokeWidth="4"/>
    <path d="M42,24 a12,12 0 0,0 0,-18" fill="none" stroke="#D32529" strokeWidth="4"/>
    <text x="85" y="35" fontFamily="Oswald, sans-serif" fontSize="30" fill="black" fontWeight="500">CL som</text>
  </svg>
);


// --- HELPER COMPONENTS ---

const RcaJack: React.FC<{color: 'white' | 'red'}> = ({ color }) => {
  const bgColor = color === 'red' ? 'bg-red-600' : 'bg-gray-100';
  return (
    <div className="w-5 h-5 bg-gray-500 rounded-full flex items-center justify-center shadow-inner">
      <div className={`${bgColor} w-[18px] h-[18px] rounded-full flex items-center justify-center border border-gray-600`}>
        <div className="w-1.5 h-1.5 bg-gray-800 rounded-full border border-gray-400"></div>
      </div>
    </div>
  );
};

const ComboJack: React.FC = () => (
    <div className="w-5 h-5 bg-black rounded-full flex items-center justify-center relative shadow-inner">
        <div className="w-3.5 h-3.5 bg-gray-800 rounded-full border border-gray-500 flex items-center justify-center shadow-inner">
            <div className="w-1 h-1 bg-gray-500 rounded-full"></div>
        </div>
        <div className="absolute top-[1.5px] w-0.5 h-0.5 bg-gray-500 rounded-sm"></div>
        <div className="absolute left-[3px] top-[5px] w-0.5 h-0.5 bg-gray-500 rounded-full"></div>
        <div className="absolute right-[3px] top-[5px] w-0.5 h-0.5 bg-gray-500 rounded-full"></div>
    </div>
);


const RotaryKnob: React.FC<RotaryKnobProps> = ({ label, value, onChange, min = 0, max = 100, colors, minMaxLabels = false, dbLabels = false, effectType = 'static', audioLevel = 0, textColor = 'text-black', knobIndex = 0, channelIndex = 1, effectFrame = 0, snakeSegments = [] }) => {
  const knobRef = useRef<HTMLDivElement>(null);
  const gradientRingRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ y: 0, value: 0 });

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ y: e.clientY, value });
    e.currentTarget.classList.add('cursor-grabbing');
  };

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
    if(knobRef.current) knobRef.current.classList.remove('cursor-grabbing');
  }, []);
  
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isDragging) {
      const deltaY = dragStart.y - e.clientY;
      let newValue = dragStart.value + deltaY;
      newValue = Math.max(min, Math.min(max, newValue));
      onChange(newValue);
    }
  }, [isDragging, dragStart, min, max, onChange]);

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);
  
  const rotation = ((value - min) / (max - min)) * 270 - 135;
  const progress = (value - min) / (max - min);

  const staticGradient = `conic-gradient(
    ${colors.stop1} 0deg, 
    ${colors.stop2} ${progress * 270}deg, 
    #4a5568 ${progress * 270}deg, 
    #4a5568 270deg,
    ${colors.stop3} 270deg
  )`;

    useEffect(() => {
        if (!gradientRingRef.current) return;

        const inactiveColor = '#4a5568';

        gradientRingRef.current.style.background = '';
        gradientRingRef.current.style.backgroundColor = 'transparent';
        gradientRingRef.current.style.backgroundImage = 'none';

        const zigzagSequence = [
            { c: 1, k: 0 }, { c: 2, k: 1 }, { c: 1, k: 2 }, { c: 2, k: 3 }, { c: 1, k: 4 }, { c: 2, k: 5 },
            { c: 1, k: 5 }, { c: 2, k: 4 }, { c: 1, k: 3 }, { c: 2, k: 2 }, { c: 1, k: 1 }, { c: 2, k: 0 }
        ];
        
        const pseudoRandom = (seed: number) => {
            const x = Math.sin(seed) * 10000;
            return x - Math.floor(x);
        };

        switch(effectType) {
            case 'static':
                gradientRingRef.current.style.background = staticGradient;
                break;
            case 'vu':
                const vuProgress = audioLevel > 0.1 ? audioLevel : 0;
                gradientRingRef.current.style.background = `conic-gradient(${colors.stop1} 0deg, ${colors.stop2} ${vuProgress * 270}deg, ${inactiveColor} ${vuProgress * 270}deg)`;
                break;
            case 'scanner': {
                const totalKnobs = 12;
                const scanDuration = 3000;
                const position = (Math.sin(effectFrame / (scanDuration / (2 * Math.PI))) + 1) / 2 * (totalKnobs + 4) - 2;
                const myAbsPos = knobIndex + ((channelIndex - 1) * 6);
                const distance = Math.abs(position - myAbsPos);
                const brightness = Math.max(0, 1 - distance / 2.5);
                const finalOpacity = Math.min(1, brightness * 6.0);
                
                gradientRingRef.current.style.backgroundColor = inactiveColor;
                if (finalOpacity > 0.05) {
                    const brightColor = `rgba(60, 150, 255, ${finalOpacity})`;
                    gradientRingRef.current.style.backgroundImage = `radial-gradient(circle, ${brightColor} 60%, transparent 90%)`;
                }
                break;
            }
            case 'chaseUp': {
                const chaseSpeedUp = 150;
                const chasePosUp = (effectFrame / chaseSpeedUp) % 7;
                const distUp = Math.abs(chasePosUp - (knobIndex + 0.5));
                const brightUp = Math.max(0, 1 - distUp / 1.8);
                const finalOpacityUp = Math.min(1, brightUp * 6.0);

                gradientRingRef.current.style.backgroundColor = inactiveColor;
                if (finalOpacityUp > 0.05) {
                    const brightColor = `rgba(255, 30, 30, ${finalOpacityUp})`;
                    gradientRingRef.current.style.backgroundImage = `radial-gradient(circle, ${brightColor} 60%, transparent 90%)`;
                }
                break;
            }
            case 'chaseDown': {
                const chaseSpeedDown = 150;
                const chasePosDown = 6 - ((effectFrame / chaseSpeedDown) % 7);
                const distDown = Math.abs(chasePosDown - (knobIndex + 0.5));
                const brightDown = Math.max(0, 1 - distDown / 1.8);
                const finalOpacityDown = Math.min(1, brightDown * 6.0);

                gradientRingRef.current.style.backgroundColor = inactiveColor;
                if (finalOpacityDown > 0.05) {
                    const brightColor = `rgba(30, 255, 30, ${finalOpacityDown})`;
                    gradientRingRef.current.style.backgroundImage = `radial-gradient(circle, ${brightColor} 60%, transparent 90%)`;
                }
                break;
            }
            case 'rainbowWave':
                const waveSpeed = 10;
                const hue = ((knobIndex * 40) - (effectFrame / waveSpeed)) % 360;
                gradientRingRef.current.style.background = `conic-gradient(from 0deg, hsl(${hue}, 100%, 55%), hsl(${hue + 20}, 100%, 55%))`;
                break;
            case 'zigzagRed':
            case 'zigzagGreen':
            case 'zigzagBlue':
            case 'zigzagPurple': {
                const zigzagSpeed = 100;
                const currentZigzagStep = Math.floor((effectFrame / zigzagSpeed) % zigzagSequence.length);
                const targetKnob = zigzagSequence[currentZigzagStep];
                const isMyKnobActive = channelIndex === targetKnob.c && knobIndex === targetKnob.k;

                gradientRingRef.current.style.backgroundColor = inactiveColor;
                if (isMyKnobActive) {
                    let color = '';
                    if (effectType === 'zigzagRed') color = '255, 30, 30';
                    if (effectType === 'zigzagGreen') color = '30, 255, 30';
                    if (effectType === 'zigzagBlue') color = '60, 150, 255';
                    if (effectType === 'zigzagPurple') color = '192, 30, 255';

                    const brightColor = `rgba(${color}, 1.0)`;
                    gradientRingRef.current.style.backgroundImage = `radial-gradient(circle, ${brightColor} 60%, transparent 90%)`;
                }
                break;
            }
            case 'snakeRed':
            case 'snakeGreen':
            case 'snakeBlue':
            case 'snakeYellow':
            case 'snakeMulti': {
                gradientRingRef.current.style.backgroundColor = inactiveColor;
                
                const mySnakePartIndex = snakeSegments.findIndex(p => p.row === knobIndex && p.col === channelIndex);

                if (mySnakePartIndex !== -1) {
                    let color = '';
                    if (effectType === 'snakeRed') color = '255, 30, 30';
                    if (effectType === 'snakeGreen') color = '30, 255, 30';
                    if (effectType === 'snakeBlue') color = '60, 150, 255';
                    if (effectType === 'snakeYellow') color = '255, 255, 30';
                    if (effectType === 'snakeMulti') {
                        const colors = ['255, 30, 30', '30, 255, 30', '60, 150, 255', '255, 255, 30', '192, 30, 255'];
                        const snakeStep = Math.floor(effectFrame / 150);
                        const colorIndex = (snakeStep + mySnakePartIndex) % colors.length;
                        color = colors[colorIndex];
                    }
                    const brightColor = `rgba(${color}, 1.0)`;
                    gradientRingRef.current.style.backgroundImage = `radial-gradient(circle, ${brightColor} 60%, transparent 90%)`;
                } else {
                    gradientRingRef.current.style.backgroundImage = 'none';
                }
                break;
            }
            case 'twinkle': {
                gradientRingRef.current.style.backgroundColor = inactiveColor;
    
                const twinkleSpeed = 100;
                const currentTwinkleFrame = Math.floor(effectFrame / twinkleSpeed);
    
                const isOn = pseudoRandom(currentTwinkleFrame + (knobIndex ?? 0) * 5 + (channelIndex ?? 0) * 3) > 0.6;
    
                if (isOn) {
                    const modeDuration = 20;
                    const modeIndex = Math.floor(currentTwinkleFrame / modeDuration);
                    const isMultiColorMode = modeIndex % 2 === 0;
    
                    let color = '';
                    const colors = [
                        '255, 30, 30', '30, 255, 30', '60, 150, 255',
                        '255, 255, 30', '192, 30, 255', '30, 255, 255',
                    ];
    
                    if (isMultiColorMode) {
                        const colorIndex = Math.floor(pseudoRandom(currentTwinkleFrame + (knobIndex ?? 0) * 10) * colors.length);
                        color = colors[colorIndex];
                    } else {
                        const singleColorIndex = Math.floor(pseudoRandom(modeIndex) * colors.length);
                        color = colors[singleColorIndex];
                    }
                    
                    const brightColor = `rgba(${color}, 1.0)`;
                    gradientRingRef.current.style.backgroundImage = `radial-gradient(circle, ${brightColor} 60%, transparent 90%)`;
                } else {
                     gradientRingRef.current.style.backgroundImage = 'none';
                }
    
                break;
            }
            default:
                gradientRingRef.current.style.background = staticGradient;
        }
    }, [effectType, staticGradient, colors, audioLevel, effectFrame, knobIndex, channelIndex, snakeSegments]);


  return (
    <div className="flex flex-col items-center space-y-1 w-16">
      <span className={`${textColor} text-[10px] font-bold tracking-tighter`}>{label}</span>
      <div 
        className="relative w-12 h-12 flex items-center justify-center cursor-grab"
        onMouseDown={handleMouseDown}
        ref={knobRef}
      >
        <div 
          ref={gradientRingRef}
          className="absolute w-full h-full rounded-full"
          style={{ transform: 'rotate(-135deg)'}}
        >
          <div className="absolute w-full h-full flex items-center justify-center">
            <div className="w-[85%] h-[85%] bg-gray-200 rounded-full"></div>
          </div>
        </div>
        <div className="absolute w-10 h-10 bg-black rounded-full shadow-inner flex items-center justify-center" style={{ transform: `rotate(${rotation}deg)` }}>
          <div className="w-1 h-3 bg-white rounded-full translate-y-[-10px]"></div>
        </div>
      </div>
      <div className="relative w-full text-[8px] text-gray-600 font-bold">
        {minMaxLabels && <>
          <span className="absolute left-1">MIN</span>
          <span className="absolute right-1">MAX</span>
        </>}
        {dbLabels && <>
          <span className="absolute left-1">-15</span>
          <span className="absolute right-1">+15</span>
        </>}
      </div>
    </div>
  );
};


const ChannelStrip: React.FC<{ channel: number, ledEffect: LedEffect, audioLevel: number, animationFrame: number, snakeSegments: SnakeSegment[] }> = ({ channel, ledEffect, audioLevel, animationFrame, snakeSegments }) => {
    const [knobs, setKnobs] = useState({
        gain: 50, high: 50, midHigh: 50, midLow: 50, low: 50, level: 50
    });

    const handleKnobChange = (knob: keyof typeof knobs, value: number) => {
        setKnobs(prev => ({...prev, [knob]: value}));
    }

    const knobData = [
        { label: 'GAIN', key: 'gain', colors: { stop1: '#4ade80', stop2: '#16a34a', stop3: '#166534' }, minMaxLabels: true },
        { label: 'HIGH', key: 'high', colors: { stop1: '#60a5fa', stop2: '#2563eb', stop3: '#1e3a8a' }, dbLabels: true, min: 0, max: 100},
        { label: 'MID HIGH', key: 'midHigh', colors: { stop1: '#facc15', stop2: '#ca8a04', stop3: '#713f12' }, dbLabels: true, min: 0, max: 100 },
        { label: 'MID LOW', key: 'midLow', colors: { stop1: '#c084fc', stop2: '#9333ea', stop3: '#581c87' }, dbLabels: true, min: 0, max: 100 },
        { label: 'LOW', key: 'low', colors: { stop1: '#f472b6', stop2: '#db2777', stop3: '#831843' }, dbLabels: true, min: 0, max: 100 },
        { label: 'LEVEL', key: 'level', colors: { stop1: '#fb923c', stop2: '#f97316', stop3: '#7c2d12' }, minMaxLabels: false, min: 0, max: 100 },
    ];

    return (
        <div className="flex flex-col items-center space-y-3 p-2 border-l border-r border-gray-800">
            {knobData.map((k, i) => (
                <RotaryKnob
                    key={k.key}
                    label={k.label}
                    value={knobs[k.key as keyof typeof knobs]}
                    onChange={(v) => handleKnobChange(k.key as keyof typeof knobs, v)}
                    colors={k.colors}
                    minMaxLabels={k.minMaxLabels}
                    dbLabels={k.dbLabels}
                    effectType={ledEffect}
                    audioLevel={audioLevel}
                    textColor="text-gray-300"
                    knobIndex={i}
                    channelIndex={channel}
                    effectFrame={animationFrame}
                    snakeSegments={snakeSegments}
                />
            ))}
            <div className="flex flex-col items-center space-y-1 pt-2">
              <span className="text-gray-300 text-[10px] font-bold">MUTE</span>
              <button className="w-4 h-4 rounded-full bg-gray-700 border-2 border-gray-500 shadow-inner"></button>
            </div>
             <div className="flex flex-col items-center space-y-1 text-[9px] font-bold text-gray-300">
              <div className="flex items-center space-x-1"><div className="w-2 h-2 rounded-full bg-red-600"></div><span>CLIP</span></div>
              <div className="flex items-center space-x-1"><div className="w-2 h-2 rounded-full bg-green-500"></div><span>SIGNAL</span></div>
            </div>
            <div className="w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center text-white text-lg font-bold border-2 border-gray-500">{channel}</div>
        </div>
    );
}

const LedMeter: React.FC<{ level: number, isClipping: boolean }> = ({ level, isClipping }) => {
    const leds = [
        { label: "CLIP", threshold: 0.95, color: 'bg-red-500', glow: 'led-glow-red', position: 98 },
        { label: "+6", threshold: 0.90, color: 'bg-yellow-400', glow: 'led-glow-yellow', position: 91.5 },
        { label: "0", threshold: 0.80, color: 'bg-green-500', glow: 'led-glow-green', position: 85 },
        { label: "-6", threshold: 0.72, color: 'bg-green-500', glow: 'led-glow-green', position: 78 },
        { label: "-20", threshold: 0.60, color: 'bg-green-500', glow: 'led-glow-green', position: 55 },
        { label: "", threshold: 0.45, color: 'bg-green-500', glow: 'led-glow-green', position: 41 },
        { label: "", threshold: 0.30, color: 'bg-green-500', glow: 'led-glow-green', position: 27 },
    ];

    return (
        <>
            {leds.map((led, i) => {
                const isOn = led.label === "CLIP" ? isClipping : level >= led.threshold;
                return (
                    <div key={i} className="absolute w-full flex items-center" style={{ bottom: `${led.position}%`, transform: 'translateY(50%)' }}>
                        {led.label && <span className="text-[9px] text-black font-bold mr-2 w-8 text-right">{led.label}</span>}
                        {!led.label && <div className="w-8 mr-2"></div>}
                        <div className={`w-2.5 h-2.5 rounded-full border border-black/20 ${isOn ? `${led.color} ${led.glow}` : 'bg-gray-600'}`}></div>
                    </div>
                )
            })}
        </>
    );
};

const FaderScale: React.FC = () => {
    const majorTicks = [ 98, 85, 71.5, 62, 55, 48, 41, 27, 13, 0 ];
    const minorTicks = [91.5, 78, 66.5, 34, 20, 6.5 ];

    return (
        <div className="absolute top-0 left-full h-full w-8 pointer-events-none text-black font-bold text-[9px] ml-2">
            {majorTicks.map((pos, i) => (
                 <div key={`major-${i}`} className="absolute left-0" style={{ bottom: `${pos}%`, transform: 'translateY(50%)' }}>
                    <div className="w-3 h-px bg-black"></div>
                 </div>
            ))}
             {minorTicks.map((pos, i) => (
                 <div key={`minor-${i}`} className="absolute left-0" style={{ bottom: `${pos}%`, transform: 'translateY(50%)' }}>
                    <div className="w-2 h-px bg-gray-600"></div>
                 </div>
            ))}
        </div>
    );
};

const MainFader: React.FC<{ value: number; onChange: (value: number) => void }> = ({ value, onChange }) => {
    const trackRef = useRef<HTMLDivElement>(null);
    const isDraggingRef = useRef(false);

    const handleInteraction = useCallback((clientY: number) => {
        if (!trackRef.current) return;
        const trackRect = trackRef.current.getBoundingClientRect();
        const relativeY = clientY - trackRect.top;
        let newValue = 1 - (relativeY / trackRect.height);
        newValue = Math.max(0, Math.min(1, newValue));
        onChange(newValue);
    }, [onChange]);

    const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
        isDraggingRef.current = true;
        handleInteraction(e.clientY);
        
        const handleMouseMove = (moveEvent: MouseEvent) => {
            if (isDraggingRef.current) {
                handleInteraction(moveEvent.clientY);
            }
        };
        const handleMouseUp = () => {
            isDraggingRef.current = false;
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
    };

    const thumbPosition = value * 100;

    return (
        <div 
            ref={trackRef}
            className="fader-track"
            onMouseDown={handleMouseDown}
        >
            <div 
                className="fader-thumb"
                style={{ bottom: `calc(${thumbPosition}% - 25px)` }}
            />
        </div>
    );
};


const App: React.FC = () => {
    // Audio state
    const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
    const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
    const gainNodeRef = useRef<GainNode | null>(null);
    const audioSourceRef = useRef<MediaElementAudioSourceNode | null>(null);
    const [mainVolume, setMainVolume] = useState(0.5);
    const [audioLevel, setAudioLevel] = useState(0);
    const [isClipping, setIsClipping] = useState(false);
    const clipTimeoutRef = useRef<number | null>(null);


    // UI State
    const [ledEffect, setLedEffect] = useState<LedEffect>('static');
    const [animationFrame, setAnimationFrame] = useState(0);
    const [cycleIndex, setCycleIndex] = useState(0);
    const effects: LedEffect[] = ['static', 'vu', 'scanner', 'chaseUp', 'chaseDown', 'rainbowWave', 'zigzagRed', 'zigzagGreen', 'zigzagBlue', 'zigzagPurple', 'snakeRed', 'snakeGreen', 'snakeBlue', 'snakeYellow', 'snakeMulti', 'twinkle', 'cycleAll'];
    const cycleEffects: LedEffect[] = ['scanner', 'chaseUp', 'chaseDown', 'rainbowWave', 'zigzagRed', 'zigzagGreen', 'zigzagBlue', 'zigzagPurple', 'snakeRed', 'snakeGreen', 'snakeBlue', 'snakeYellow', 'snakeMulti', 'twinkle'];

    const [snakeState, setSnakeState] = useState<SnakeState>({
      segments: [],
      direction: 'UP'
    });
    const lastUpdateTime = useRef(0);
    const audioRef = useRef<HTMLAudioElement>(null);

    useEffect(() => {
        if (ledEffect !== 'cycleAll') return;

        const intervalId = setInterval(() => {
            setCycleIndex(prevIndex => (prevIndex + 1) % cycleEffects.length);
        }, 5000); // 5 seconds per effect

        return () => clearInterval(intervalId);
    }, [ledEffect, cycleEffects.length]);
    
    // Effect for handling ALL animations
    useEffect(() => {
        const currentEffectToAnimate = ledEffect === 'cycleAll' ? cycleEffects[cycleIndex] : ledEffect;
        if (currentEffectToAnimate === 'static' || currentEffectToAnimate === 'vu') return;

        let frameId: number;
        const snakeSpeed = 120; // ms per step

        const animate = (time: number) => {
            setAnimationFrame(time);

            if (currentEffectToAnimate.startsWith('snake')) {
                if (time - lastUpdateTime.current > snakeSpeed) {
                    lastUpdateTime.current = time;
                    setSnakeState(prevState => {
                        const { segments, direction } = prevState;
                        if (segments.length === 0) { // Should be initialized by the other useEffect
                            return prevState;
                        }
                        
                        const head = segments[0];
                        let newHead: SnakeSegment;
                        let newDirection = direction;

                        const nextRow = head.row + (direction === 'UP' ? 1 : -1);
                        
                        // Check for turns
                        if (head.row === 5 && direction === 'UP') {
                            newHead = { row: 5, col: head.col === 1 ? 2 : 1 };
                            newDirection = 'DOWN';
                        } else if (head.row === 0 && direction === 'DOWN') {
                            newHead = { row: 0, col: head.col === 1 ? 2 : 1 };
                            newDirection = 'UP';
                        } else { // Normal movement or lane change
                            const pseudoRandom = (seed: number) => {
                                const x = Math.sin(seed) * 10000;
                                return x - Math.floor(x);
                            };
                            const jumpChance = (head.row === 1 || head.row === 3) ? 0.3 : 0.0;
                            if (pseudoRandom(time) < jumpChance) {
                               newHead = { row: nextRow, col: head.col === 1 ? 2 : 1 };
                            } else {
                               newHead = { row: nextRow, col: head.col };
                            }
                        }

                        const newSegments = [newHead, ...segments.slice(0, 3)]; // Keep length at 4
                        
                        return { segments: newSegments, direction: newDirection };
                    });
                }
            }

            frameId = requestAnimationFrame(animate);
        };
        frameId = requestAnimationFrame(animate);

        return () => cancelAnimationFrame(frameId);
    }, [ledEffect, cycleIndex, cycleEffects]);
    
    // Effect for initializing/resetting the snake
    useEffect(() => {
        const isSnakeEffect = (ledEffect === 'cycleAll' ? cycleEffects[cycleIndex] : ledEffect).startsWith('snake');
        if (isSnakeEffect) {
            setSnakeState({
                segments: [
                    { row: 0, col: 1 },
                    { row: -1, col: 1 },
                    { row: -2, col: 1 },
                    { row: -3, col: 1 },
                ],
                direction: 'UP',
            });
        }
    }, [ledEffect, cycleIndex]);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files[0]) {
            const file = event.target.files[0];
            const url = URL.createObjectURL(file);
            if(audioRef.current) {
                audioRef.current.src = url;
                audioRef.current.load();
                audioRef.current.play();
            }
        }
    };

    const setupAudioContext = () => {
        if (audioContext) return;

        const context = new (window.AudioContext || (window as any).webkitAudioContext)();
        setAudioContext(context);
        
        const gain = context.createGain();
        gain.gain.value = mainVolume;
        gainNodeRef.current = gain;

        const analyserNode = context.createAnalyser();
        analyserNode.fftSize = 256;
        setAnalyser(analyserNode);

        if (audioRef.current && !audioSourceRef.current) {
            const source = context.createMediaElementSource(audioRef.current);
            audioSourceRef.current = source;
            source.connect(analyserNode).connect(gain).connect(context.destination);
        }
    };
    
    useEffect(() => {
        if(gainNodeRef.current) {
            gainNodeRef.current.gain.value = mainVolume * mainVolume; // More natural volume curve
        }
    }, [mainVolume]);

    useEffect(() => {
        if (!analyser) return;

        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        let animationFrameId: number;

        const renderFrame = () => {
            analyser.getByteFrequencyData(dataArray);
            const sum = dataArray.reduce((a, b) => a + b, 0);
            const average = sum / bufferLength;
            const normalizedLevel = average / 128;
            setAudioLevel(normalizedLevel); 

            if (normalizedLevel >= 0.95) {
                setIsClipping(true);
                if (clipTimeoutRef.current) {
                    clearTimeout(clipTimeoutRef.current);
                }
                clipTimeoutRef.current = window.setTimeout(() => {
                    setIsClipping(false);
                }, 300);
            }

            animationFrameId = requestAnimationFrame(renderFrame);
        };
        renderFrame();

        return () => {
            cancelAnimationFrame(animationFrameId);
             if (clipTimeoutRef.current) {
                clearTimeout(clipTimeoutRef.current);
            }
        };
    }, [analyser]);

    const cycleLedEffect = () => {
        const currentIndex = effects.indexOf(ledEffect);
        const nextIndex = (currentIndex + 1) % effects.length;
        setLedEffect(effects[nextIndex]);
    };
    
    const effectToDisplay = ledEffect === 'cycleAll' ? cycleEffects[cycleIndex] : ledEffect;

    return (
        <div className="bg-gray-800 min-h-screen flex items-center justify-center p-4">
            <div className="bg-gray-200 w-auto inline-block rounded-md shadow-2xl border-t-2 border-l-2 border-r-4 border-b-4 border-gray-400 p-2 space-y-2">
                
                {/* --- TOP I/O SECTION --- */}
                <div className="grid grid-cols-2 gap-2 border-b-2 border-gray-400 pb-2">
                    {/* INPUTS */}
                    <div className="bg-gray-300 p-2 rounded border border-gray-400">
                        <div className="flex justify-between items-center mb-1">
                            <TarampsLogo />
                            <span className="font-oswald text-lg">IN</span>
                        </div>
                        <div className="flex justify-around">
                            <div className="flex flex-col items-center space-y-1">
                                <span className="text-[9px] font-bold">LINE</span>
                                <div className="w-4 h-4 rounded-full bg-gray-600 flex items-center justify-center text-white text-[8px] font-bold border border-gray-500">1</div>
                                <RcaJack color="white" />
                                <RcaJack color="red" />
                                <span className="text-[9px] font-bold mt-1">LINE/MIC</span>
                                <ComboJack />
                            </div>
                            <div className="flex flex-col items-center space-y-1">
                                <span className="text-[9px] font-bold">LINE</span>
                                 <div className="w-4 h-4 rounded-full bg-gray-600 flex items-center justify-center text-white text-[8px] font-bold border border-gray-500">2</div>
                                <RcaJack color="white" />
                                <RcaJack color="red" />
                                <div className="w-5 h-5"></div> {/* Spacer */}
                                <div className="w-5 h-5"></div> {/* Spacer */}
                            </div>
                        </div>
                    </div>
                     {/* OUTPUTS */}
                    <div className="bg-gray-300 p-2 rounded border border-gray-400">
                        <div className="flex justify-center items-center mb-1 h-[28px]">
                             <span className="font-oswald text-base text-black">@clodooficial22</span>
                        </div>
                         <div className="flex justify-around">
                            <div className="flex flex-col items-center space-y-1">
                                <span className="text-[9px] font-bold">AUX</span>
                                <div className="w-5 h-5"></div> {/* Spacer */}
                                <RcaJack color="white" />
                                <RcaJack color="red" />
                                <div className="w-5 h-5"></div> {/* Spacer */}
                                <ComboJack />
                            </div>
                            <div className="flex flex-col items-center space-y-1">
                                <span className="text-[9px] font-bold">MAIN</span>
                                <div className="w-5 h-5"></div> {/* Spacer */}
                                <RcaJack color="white" />
                                <RcaJack color="red" />
                                <div className="w-5 h-5"></div> {/* Spacer */}
                                <ComboJack />
                            </div>
                        </div>
                    </div>
                </div>

                {/* --- MAIN BODY: KNOBS & FADER --- */}
                <div className="flex flex-row items-start border-b-2 border-gray-400 pb-2">
                    {/* Channel Strips on Black BG */}
                    <div className="flex flex-row items-start bg-black/80 rounded-md shadow-inner text-white p-1 self-stretch">
                        <ChannelStrip channel={1} ledEffect={effectToDisplay} audioLevel={audioLevel} animationFrame={animationFrame} snakeSegments={snakeState.segments} />
                        <ChannelStrip channel={2} ledEffect={effectToDisplay} audioLevel={audioLevel} animationFrame={animationFrame} snakeSegments={snakeState.segments} />
                    </div>

                    {/* Middle Controls (RGB Button) */}
                    <div className="flex flex-col justify-center items-center px-3 self-stretch space-y-1">
                        <div className="flex-grow"></div>
                        <button onClick={cycleLedEffect} className="w-8 h-8 rounded-full bg-black flex items-center justify-center shadow-md">
                           <div className="w-3 h-3 bg-red-500 rounded-full" style={{boxShadow: '0 0 4px red'}}></div>
                        </button>
                        <span className="text-[8px] font-bold text-center">RGB<br/>EFFECTS</span>
                        <div className="flex-grow"></div>
                    </div>

                    {/* Right Side (AUX, Fader, Meter) */}
                    <div className="flex flex-col space-y-2">
                        {/* AUX controls */}
                        <div className="bg-gray-300 p-2 rounded border border-gray-400">
                             <div className="flex justify-around items-center space-x-4 px-2">
                                <div className="flex flex-col items-center">
                                    <button className="w-6 h-4 bg-gray-700 rounded-sm border border-gray-500 shadow-inner"></button>
                                    <span className="text-[8px] font-bold text-center mt-1">0° 180°<br/>PHASE</span>
                                 </div>
                                <RotaryKnob label="LEVEL" value={50} onChange={() => {}} colors={{stop1: '#f97316', stop2: '#ea580c', stop3: '#9a3412'}} minMaxLabels />
                            </div>
                            <div className="text-center text-[9px] font-bold mt-2 bg-black text-white rounded-sm py-0.5 w-10 mx-auto">AUX</div>
                        </div>
                        
                        {/* Fader section */}
                        <div className="bg-gray-300 p-4 rounded border border-gray-400 relative flex justify-center items-center flex-grow">
                            <div className="relative w-[150px] h-[400px] flex justify-between items-start pt-2 pb-2">
                                <div className="relative h-full w-14">
                                    <LedMeter level={audioLevel} isClipping={isClipping} />
                                    <span className="absolute bottom-[-10px] left-1/2 -translate-x-1/2 text-[9px] font-bold text-center">OUTPUT<br/>LEVEL<br/>L+R</span>
                                 </div>
                                <div className="relative h-full w-16 flex justify-center">
                                    <MainFader value={mainVolume} onChange={setMainVolume} />
                                    <FaderScale />
                                    <span className="absolute bottom-[-10px] left-1/2 -translate-x-1/2 text-[9px] font-bold bg-black text-white px-1 rounded-sm">MAIN LEVEL</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                
                {/* --- AUDIO PLAYER & UPLOAD --- */}
                <div className="p-2">
                  <input type="file" accept="audio/*" onChange={handleFileChange} className="text-xs" />
                  <audio ref={audioRef} controls onPlay={setupAudioContext} className="w-full mt-2 h-8"></audio>
                </div>

            </div>
        </div>
    );
}

export default App;
