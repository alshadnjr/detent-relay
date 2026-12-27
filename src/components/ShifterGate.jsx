import React, { useRef, useState, useEffect, useCallback } from 'react';
import { motion, useAnimation } from 'framer-motion';
import { soundEngine } from '../audio/soundEffects';

// Unified Gate Configuration Object
export const GATE_CONFIG = {
  slots: {
    '1': { x: -68, y: -68, label: '1', key: '1' },
    '2': { x: -68, y: 68, label: '2', key: '2' },
    '3': { x: 0, y: -68, label: '3', key: '3' },
    '4': { x: 0, y: 68, label: '4', key: '4' },
    'R': { x: 68, y: 68, label: 'R', key: 'R' },
    'N': { x: 0, y: 0, label: 'N', key: 'N' },
  },
  snapRadius: 32, // Magnetic snap threshold into gear
  neutralSnapRadius: 28,
  spring: {
    type: 'spring',
    stiffness: 420,
    damping: 25,
    mass: 0.95,
  },
};

// Project pointer (px, py) strictly onto the H-pattern channel rails
function projectToHGate(px, py) {
  const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

  // Candidate points on each segment of the H pattern
  const candidates = [
    // 1. Left rail (Gears 1 & 2)
    { x: -68, y: clamp(py, -68, 68), rail: 'left' },
    // 2. Center rail (Gears 3 & 4)
    { x: 0, y: clamp(py, -68, 68), rail: 'center' },
    // 3. Right rail (Gear R)
    { x: 68, y: clamp(py, 0, 68), rail: 'right' },
    // 4. Neutral crossbar (Horizontal track)
    { x: clamp(px, -68, 68), y: 0, rail: 'neutral' },
  ];

  let bestPoint = candidates[3];
  let minDistance = Infinity;

  candidates.forEach((cand) => {
    const dist = Math.hypot(px - cand.x, py - cand.y);
    if (dist < minDistance) {
      minDistance = dist;
      bestPoint = cand;
    }
  });

  return bestPoint;
}

// Generate waypoints along H-gate for programmatic transitions
function getHPathWaypoints(start, end) {
  if (start.x === end.x && start.y === end.y) {
    return [{ x: start.x, y: start.y }];
  }
  // Same column transition
  if (start.x === end.x) {
    return [
      { x: start.x, y: start.y },
      { x: start.x, y: 0 },
      { x: end.x, y: end.y },
    ];
  }
  // Cross-column transition through neutral
  return [
    { x: start.x, y: start.y },
    { x: start.x, y: 0 },
    { x: end.x, y: 0 },
    { x: end.x, y: end.y },
  ];
}

export default function ShifterGate({
  currentGear,
  onSelectGear,
  gearsConfig,
}) {
  const containerRef = useRef(null);
  const controls = useAnimation();
  const [isDragging, setIsDragging] = useState(false);
  const [knobPos, setKnobPos] = useState(GATE_CONFIG.slots[currentGear] || GATE_CONFIG.slots['N']);
  const prevGearRef = useRef(currentGear);
  const dragCenterRef = useRef({ x: 0, y: 0 });
  const hasCrossedNeutralRef = useRef(false);

  // Sync position when gear changes externally (keyboard, demo, click)
  useEffect(() => {
    const target = GATE_CONFIG.slots[currentGear] || GATE_CONFIG.slots['N'];
    const prev = GATE_CONFIG.slots[prevGearRef.current] || GATE_CONFIG.slots['N'];
    prevGearRef.current = currentGear;

    if (!isDragging) {
      const waypoints = getHPathWaypoints(prev, target);
      if (waypoints.length > 1) {
        controls.start({
          x: waypoints.map((p) => p.x),
          y: waypoints.map((p) => p.y),
          transition: {
            duration: 0.28,
            ease: 'easeInOut',
            times: waypoints.length === 3 ? [0, 0.45, 1] : [0, 0.3, 0.65, 1],
          },
        });
      } else {
        controls.start({
          x: target.x,
          y: target.y,
          transition: GATE_CONFIG.spring,
        });
      }
      setKnobPos(target);
    }
  }, [currentGear, isDragging, controls]);

  // Pointer Down (Start Drag with Pointer Capture)
  const handlePointerDown = (e) => {
    e.preventDefault();
    e.stopPropagation();

    const plate = containerRef.current;
    if (!plate) return;

    const rect = plate.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    dragCenterRef.current = { x: centerX, y: centerY };

    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    hasCrossedNeutralRef.current = false;
  };

  // Pointer Move (Strict H-Gate Kinematic Projection)
  const handlePointerMove = (e) => {
    if (!isDragging) return;

    const rawX = e.clientX - dragCenterRef.current.x;
    const rawY = e.clientY - dragCenterRef.current.y;

    const projected = projectToHGate(rawX, rawY);

    // Play light click when crossing through the neutral horizontal crossbar
    if (Math.abs(projected.y) < 8 && !hasCrossedNeutralRef.current) {
      soundEngine.playNeutral();
      hasCrossedNeutralRef.current = true;
    } else if (Math.abs(projected.y) > 20) {
      hasCrossedNeutralRef.current = false;
    }

    setKnobPos({ x: projected.x, y: projected.y });
    controls.set({ x: projected.x, y: projected.y });
  };

  // Pointer Up (Release & Magnetic Snap)
  const handlePointerUp = (e) => {
    if (!isDragging) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture already released
    }
    setIsDragging(false);

    const curX = knobPos.x;
    const curY = knobPos.y;

    // Check distance to each defined gear slot
    let snappedGear = 'N';
    let minDistance = Infinity;

    Object.entries(GATE_CONFIG.slots).forEach(([gear, pos]) => {
      if (gear === 'N') return;
      const dist = Math.hypot(curX - pos.x, curY - pos.y);
      if (dist < minDistance) {
        minDistance = dist;
        snappedGear = gear;
      }
    });

    if (minDistance <= GATE_CONFIG.snapRadius) {
      // Fully engaged into a gear slot
      const target = GATE_CONFIG.slots[snappedGear];
      controls.start({
        x: target.x,
        y: target.y,
        transition: GATE_CONFIG.spring,
      });
      setKnobPos(target);
      onSelectGear(snappedGear);
    } else {
      // Released mid-travel or in neutral -> snap back to neutral
      const neutralPos = GATE_CONFIG.slots['N'];
      controls.start({
        x: neutralPos.x,
        y: neutralPos.y,
        transition: GATE_CONFIG.spring,
      });
      setKnobPos(neutralPos);
      onSelectGear('N');
      soundEngine.playNeutral();
    }
  };

  // 3D Tilt perspective calculations based on stick offset
  const tiltX = (knobPos.y / 68) * -12;
  const tiltY = (knobPos.x / 68) * 14;

  return (
    <div className="relative w-full flex flex-col items-center justify-center py-1.5 px-3 select-none perspective-[800px]">
      {/* Outer Console Bezel with Dark Titanium Finish */}
      <div className="relative w-[320px] h-[290px] rounded-3xl p-3 bg-gradient-to-b from-[#1c202a] via-[#12151c] to-[#0a0c10] border border-[#2d3444] shadow-[0_12px_32px_rgba(0,0,0,0.9),inset_0_1px_2px_rgba(255,255,255,0.15)] flex items-center justify-center">
        {/* 4 Corner Screws */}
        <div className="screw top-3 left-3" />
        <div className="screw top-3 right-3" />
        <div className="screw bottom-3 left-3" />
        <div className="screw bottom-3 right-3" />

        {/* Polished Chrome Shift Gate Faceplate */}
        <div
          ref={containerRef}
          className="chrome-plate relative w-[274px] h-[246px] rounded-2xl p-4 flex items-center justify-center overflow-hidden border border-[#94a3b8]/40 shadow-[0_6px_20px_rgba(0,0,0,0.8),inset_0_2px_4px_rgba(255,255,255,0.8),inset_0_-2px_4px_rgba(0,0,0,0.6)]"
          style={{
            background: 'linear-gradient(145deg, #e2e8f0 0%, #cbd5e1 25%, #94a3b8 50%, #64748b 75%, #475569 100%)',
          }}
        >
          {/* Anisotropic Brushed Metal Highlight */}
          <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/25 to-white/45 pointer-events-none opacity-60" />

          {/* Recessed Leather Gaiter / Bellows Layer */}
          <div className="absolute inset-4 rounded-xl bg-[#090b0e] border border-[#1b212d] shadow-[inset_0_6px_16px_rgba(0,0,0,0.95)] overflow-hidden">
            <div className="leather-texture absolute inset-0 opacity-40" />
            
            {/* Ambient Active Slot Lighting */}
            <div
              className="absolute w-36 h-36 rounded-full blur-2xl transition-all duration-500 pointer-events-none opacity-45 -translate-x-1/2 -translate-y-1/2"
              style={{
                left: `calc(50% + ${knobPos.x}px)`,
                top: `calc(50% + ${knobPos.y}px)`,
                backgroundColor: gearsConfig[currentGear]?.color || '#38bdf8',
              }}
            />
          </div>

          {/* SVG H-Pattern Gate Channels */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <svg
              viewBox="0 0 240 220"
              className="w-[240px] h-[220px] drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
            >
              {/* Left Column (1 to 2) */}
              <rect x="42" y="32" width="22" height="156" rx="11" fill="#06070a" stroke="#1e293b" strokeWidth="2.5" />
              {/* Center Column (3 to 4) */}
              <rect x="109" y="32" width="22" height="156" rx="11" fill="#06070a" stroke="#1e293b" strokeWidth="2.5" />
              {/* Right Column (R only) */}
              <rect x="176" y="100" width="22" height="88" rx="11" fill="#06070a" stroke="#1e293b" strokeWidth="2.5" />
              {/* Cross Channel (Horizontal rail) */}
              <rect x="42" y="99" width="156" height="22" rx="4" fill="#06070a" stroke="#1e293b" strokeWidth="2.5" />
            </svg>
          </div>

          {/* Interactive Slot Click Targets and Engraved Slot Indicators */}
          {Object.entries(GATE_CONFIG.slots).map(([gear, pos]) => {
            if (gear === 'N') return null;
            const gearData = gearsConfig[gear];
            const isEngaged = currentGear === gear;
            const gearColor = gearData?.color || '#38bdf8';

            return (
              <button
                key={gear}
                onClick={() => onSelectGear(gear)}
                className="absolute z-20 flex flex-col items-center justify-center w-12 h-12 -translate-x-1/2 -translate-y-1/2 group cursor-pointer"
                style={{
                  left: `calc(50% + ${pos.x}px)`,
                  top: `calc(50% + ${pos.y}px)`,
                }}
                title={`Shift to Gear ${gear}: ${gearData?.name || gear}`}
              >
                {/* Slot Glow Indicator Dot */}
                <div
                  className={`w-3.5 h-3.5 rounded-full transition-all duration-300 border ${
                    isEngaged
                      ? 'scale-125 shadow-[0_0_14px_var(--glow)] border-white'
                      : 'border-[#475569] bg-[#1e293b]/70 group-hover:border-[#94a3b8] group-hover:scale-110'
                  }`}
                  style={{
                    backgroundColor: isEngaged ? gearColor : '#0f172a',
                    '--glow': gearColor,
                  }}
                />

                {/* Engraved Gear Digit on Chrome Plate */}
                <span
                  className={`absolute font-['Chakra_Petch'] font-black text-sm transition-all duration-300 select-none ${
                    pos.y < 0 ? '-top-3.5' : '-bottom-3.5'
                  } ${
                    isEngaged
                      ? 'scale-110 font-bold'
                      : 'text-[#1e293b] group-hover:text-[#0f172a]'
                  }`}
                  style={{
                    color: isEngaged ? gearColor : '#1e293b',
                    textShadow: isEngaged
                      ? `0 0 10px ${gearColor}, 0 1px 1px #fff`
                      : '0 1px 1px rgba(255,255,255,0.7), 0 -1px 1px rgba(0,0,0,0.5)',
                  }}
                >
                  {gear}
                </span>
              </button>
            );
          })}

          {/* Central Neutral Slot click target */}
          <button
            onClick={() => onSelectGear('N')}
            className="absolute z-10 w-10 h-10 -translate-x-1/2 -translate-y-1/2 rounded-full cursor-pointer opacity-0 hover:opacity-100 transition-opacity"
            style={{ left: '50%', top: '50%' }}
            title="Neutral"
          />

          {/* 3D Moving Shifter Knob with Pointer Capture */}
          <motion.div
            className={`absolute z-30 flex items-center justify-center pointer-events-auto touch-none select-none ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
            style={{
              // Half the 64px knob, so its centre is on the slot. Framer Motion owns
              // `transform`, so a translate class would be overwritten.
              left: 'calc(50% - 32px)',
              top: 'calc(50% - 32px)',
              rotateX: tiltX,
              rotateY: tiltY,
            }}
            animate={controls}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          >
            {/* Shifter Shaft Rod Shadow */}
            <div className="absolute w-9 h-9 rounded-full bg-black/80 blur-md pointer-events-none translate-y-3" />

            {/* Polished Chrome Sphere Knob */}
            <div className={`chrome-knob relative w-16 h-16 rounded-full flex items-center justify-center shadow-[0_14px_28px_rgba(0,0,0,0.9),0_6px_10px_rgba(0,0,0,0.7)] transition-transform ${isDragging ? 'scale-105' : ''}`}>
              {/* Radial Specular Chrome Reflection */}
              <div className="absolute inset-0 rounded-full bg-gradient-to-br from-white via-[#cbd5e1] via-40% to-[#334155] border-2 border-white/60" />
              
              {/* Secondary Reflection Ring */}
              <div className="absolute inset-1 rounded-full bg-gradient-to-tl from-[#1e293b] via-[#64748b] to-[#f8fafc] opacity-90 shadow-inner" />

              {/* Gloss Highlight Crescent */}
              <div className="absolute top-1 left-2 w-8 h-5 rounded-full bg-gradient-to-b from-white/90 to-transparent transform -rotate-25 blur-[0.5px]" />

              {/* Top Metallic Badge with Shift Pattern Diagram */}
              <div className="relative z-10 w-9 h-9 rounded-full bg-gradient-to-b from-[#0f172a] to-[#020617] border border-[#475569] shadow-[inset_0_2px_6px_rgba(0,0,0,0.9)] flex flex-col items-center justify-center p-1">
                {/* Miniature 6-speed H diagram */}
                <div className="flex justify-between w-6 text-[6.5px] font-['Chakra_Petch'] font-bold text-[#94a3b8] leading-none">
                  <span className={currentGear === '1' ? 'text-cyan-400 font-extrabold' : ''}>1</span>
                  <span className={currentGear === '3' ? 'text-purple-400 font-extrabold' : ''}>3</span>
                  <span className="text-[#475569]">|</span>
                </div>
                <div className="w-6 h-[1.5px] bg-[#475569] my-[1px] relative">
                  {/* Active dot in knob center badge */}
                  <div
                    className="absolute w-1 h-1 rounded-full bg-cyan-400 -top-[1.25px] transition-all duration-300"
                    style={{
                      left: currentGear === '1' || currentGear === '2' ? '15%' : currentGear === '3' || currentGear === '4' ? '50%' : '85%',
                    }}
                  />
                </div>
                <div className="flex justify-between w-6 text-[6.5px] font-['Chakra_Petch'] font-bold text-[#94a3b8] leading-none">
                  <span className={currentGear === '2' ? 'text-amber-400 font-extrabold' : ''}>2</span>
                  <span className={currentGear === '4' ? 'text-emerald-400 font-extrabold' : ''}>4</span>
                  <span className={currentGear === 'R' ? 'text-rose-400 font-extrabold' : ''}>R</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
