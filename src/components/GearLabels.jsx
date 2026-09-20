import React from 'react';

export default function GearLabels({
  currentGear,
  gearsConfig,
  onSelectGear,
}) {
  const gearList = ['1', '2', '3', '4', 'R'];

  return (
    <div className="w-full px-3 py-1 flex flex-col gap-1.5 select-none">
      <div className="flex items-center justify-between text-[9px] font-mono text-[#5b6e8f] px-1 uppercase tracking-wider font-semibold">
        <span>Quick Select / Hotkeys</span>
        <span>Keys [1-4, R]</span>
      </div>

      <div className="grid grid-cols-5 gap-1.5">
        {gearList.map((gearKey) => {
          const gear = gearsConfig[gearKey];
          if (!gear) return null;
          const isEngaged = currentGear === gearKey;
          const color = gear.color || '#38bdf8';

          return (
            <button
              key={gearKey}
              onClick={() => onSelectGear(gearKey)}
              className={`relative flex flex-col items-center justify-center p-1.5 rounded-lg border transition-all duration-200 cursor-pointer ${
                isEngaged
                  ? 'bg-gradient-to-b from-[#1b2434] to-[#0d131f] shadow-lg scale-[1.03]'
                  : 'bg-[#0b0e14] border-[#1d2535] hover:border-[#384867] hover:bg-[#121824]'
              }`}
              style={{
                borderColor: isEngaged ? color : undefined,
                boxShadow: isEngaged ? `0 0 12px ${gear.glowColor || 'rgba(56, 189, 248, 0.4)'}` : undefined,
              }}
            >
              {/* Gear key badge */}
              <div
                className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-['Orbitron'] font-black transition-colors"
                style={{
                  backgroundColor: isEngaged ? color : '#182030',
                  color: isEngaged ? '#05070a' : '#94a3b8',
                }}
              >
                {gearKey}
              </div>

              {/* Model short title */}
              <span
                className="text-[9px] font-['Chakra_Petch'] font-bold tracking-tight mt-1 truncate max-w-full"
                style={{
                  color: isEngaged ? color : '#cbd5e1',
                }}
              >
                {gear.name}
              </span>

              {/* Category Tag */}
              <span className="text-[7.5px] font-mono text-[#506385] uppercase tracking-tighter">
                {gear.tag || 'MOD'}
              </span>

              {/* Active neon bottom bar */}
              {isEngaged && (
                <div
                  className="absolute bottom-0 left-2 right-2 h-[2px] rounded-full"
                  style={{ backgroundColor: color }}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
