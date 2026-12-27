import React from 'react';
import { CheckCircle2, AlertCircle, Terminal, Cpu, Zap, Activity } from 'lucide-react';

export default function LcdGauge({
  currentGear,
  gearConfig,
  tmuxStatus,
  isShifting,
}) {
  const activeGear = gearConfig || {
    name: currentGear === 'N' ? 'NEUTRAL' : currentGear,
    modelId: 'auto',
    command: '/model set auto',
    description: 'Idle / Ready',
    tag: 'IDLE',
    color: '#38bdf8',
    glowColor: 'rgba(56, 189, 248, 0.5)',
  };

  const isAlive = tmuxStatus?.isAlive ?? false;
  const lastCommand = tmuxStatus?.lastCommand;
  const lastCmdSuccess = lastCommand ? lastCommand.success : true;
  // When something went wrong, say what instead of repeating the command
  const lastCmdText = (!lastCmdSuccess && lastCommand?.error) || lastCommand?.command || 'Ready';

  const accentColor = activeGear.color || '#38bdf8';

  return (
    <div className="w-full px-3 py-2 flex flex-col">
      {/* LCD Outer Bezel Frame */}
      <div className="lcd-bezel relative rounded-xl p-2.5 shadow-2xl border border-[#2b3345] bg-gradient-to-b from-[#090b10] via-[#050608] to-[#0d1017]">
        {/* Glass Screen Glare Overlay */}
        <div className="absolute inset-0 rounded-xl pointer-events-none bg-gradient-to-tr from-transparent via-white/[0.03] to-white/[0.08] z-20" />

        {/* LCD Inner Screen */}
        <div className="lcd-screen relative rounded-lg p-3 overflow-hidden bg-[#07090e] border border-[#171d2b] flex flex-col gap-2 z-10 shadow-inner">
          {/* Subtle horizontal scanline grid */}
          <div className="lcd-scanlines pointer-events-none absolute inset-0 z-0 opacity-25" />

          {/* Top Status Ticker Row */}
          <div className="relative z-10 flex items-center justify-between border-b border-[#1b2334] pb-1.5 text-[9.5px] font-mono text-[#73829c]">
            <div className="flex items-center gap-1.5">
              <Terminal className="w-3 h-3 text-[#506385]" />
              <span className="tracking-wider uppercase font-semibold text-[#8fa0c0]">
                {tmuxStatus?.pane || 'detent0:0.0'}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <Activity
                className={`w-3 h-3 transition-colors ${
                  isAlive ? 'text-emerald-400 animate-pulse' : 'text-rose-500'
                }`}
              />
              <span
                className={`font-semibold tracking-wider ${
                  isAlive ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {isAlive ? 'SYNC: ACTIVE' : 'SYNC: OFFLINE'}
              </span>
            </div>
          </div>

          {/* Main Gear & Model Display Section */}
          <div className="relative z-10 flex items-center justify-between py-1">
            {/* Left: Oversized 7-segment style Gear Indicator */}
            <div className="flex items-center gap-3">
              <div className="relative flex items-center justify-center w-14 h-14 rounded-lg bg-[#040508] border border-[#222c3d] shadow-[inset_0_2px_8px_rgba(0,0,0,0.8)]">
                <span
                  className="font-['Orbitron'] font-black text-3xl tracking-tighter transition-all duration-300"
                  style={{
                    color: accentColor,
                    textShadow: `0 0 16px ${accentColor}, 0 0 30px ${accentColor}`,
                  }}
                >
                  {currentGear}
                </span>
                <span className="absolute bottom-1 right-1.5 text-[7.5px] font-mono text-[#41506b] font-bold">
                  GEAR
                </span>
              </div>

              {/* Middle: Active Model Info */}
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span
                    className="font-['Chakra_Petch'] font-bold text-lg tracking-wider uppercase transition-colors"
                    style={{ color: accentColor }}
                  >
                    {activeGear.name}
                  </span>
                  <span
                    className="text-[8px] font-mono font-bold px-1.5 py-0.2 rounded border uppercase tracking-widest"
                    style={{
                      borderColor: `${accentColor}44`,
                      backgroundColor: `${accentColor}18`,
                      color: accentColor,
                    }}
                  >
                    {activeGear.tag || 'MODEL'}
                  </span>
                </div>

                <div className="text-[11px] font-mono text-[#9bb0d4] tracking-tight truncate max-w-[190px]">
                  {activeGear.modelId}
                </div>

                <div className="text-[9px] text-[#5b6e8f] font-sans italic truncate max-w-[190px]">
                  {activeGear.description}
                </div>
              </div>
            </div>

            {/* Right: Shifting Animation Indicator */}
            {isShifting && (
              <div className="flex items-center gap-1 px-2 py-1 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-mono font-bold animate-pulse">
                <Zap className="w-3 h-3 animate-spin" />
                <span>SHIFT</span>
              </div>
            )}
          </div>

          {/* Animated 12-Segment LED Tachometer Bar */}
          <div className="relative z-10 flex items-center justify-between px-1 py-1 bg-[#040609] rounded border border-[#161c28]">
            <span className="text-[7.5px] font-mono font-bold text-[#44526b] tracking-wider uppercase">
              RPM ×1000
            </span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((seg) => {
                const isRedline = seg > 10;
                const isWarning = seg > 8 && seg <= 10;
                const isLit = isShifting ? seg <= 11 : seg <= (currentGear === 'N' ? 2 : (parseInt(currentGear) || 4) + 2);
                let segColor = isLit
                  ? isRedline
                    ? '#f43f5e'
                    : isWarning
                    ? '#f59e0b'
                    : '#10b981'
                  : '#131b28';

                return (
                  <div
                    key={seg}
                    className="w-3.5 h-1.5 rounded-[1px] transition-all duration-200"
                    style={{
                      backgroundColor: segColor,
                      boxShadow: isLit ? `0 0 6px ${segColor}` : 'none',
                    }}
                  />
                );
              })}
            </div>
          </div>

          {/* Bottom Last Command Readout Line */}
          <div className="relative z-10 pt-1.5 border-t border-[#1b2334] flex items-center justify-between text-[10px] font-mono">
            <div className="flex items-center gap-1.5 truncate max-w-[270px]">
              {lastCmdSuccess ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              )}
              <span
                className={`truncate ${
                  lastCmdSuccess ? 'text-[#84a0c6]' : 'text-rose-300 font-semibold'
                }`}
                title={lastCmdText}
              >
                {lastCmdText}
              </span>
            </div>

            <div className="text-[8px] text-[#4b5973] uppercase font-bold shrink-0 ml-1">
              STATUS {lastCmdSuccess ? '✓' : '✗'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
