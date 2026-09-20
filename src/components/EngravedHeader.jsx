import React from 'react';
import { Pin, Volume2, VolumeX, Settings, Minus, X, Play, Square } from 'lucide-react';
import { tmuxClient } from '../utils/tmuxClient';

export default function EngravedHeader({
  isAlive,
  sessionName,
  alwaysOnTop,
  onToggleAlwaysOnTop,
  soundMuted,
  onToggleSound,
  onOpenSettings,
  isDemoMode,
  onToggleDemo,
}) {
  return (
    <header className="relative w-full select-none pt-2.5 pb-2 px-3 flex flex-col gap-1.5 border-b border-[#252a36] bg-gradient-to-b from-[#1c1f26] via-[#14161c] to-[#0f1116] shadow-lg rounded-t-2xl window-drag">
      {/* 4 Corner Screws */}
      <div className="screw top-1.5 left-1.5" />
      <div className="screw top-1.5 right-1.5" />

      {/* Top action row */}
      <div className="flex items-center justify-between no-drag px-1">
        {/* Connection Status Pill & Demo indicator */}
        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#0a0c10] border border-[#2a2f3d] shadow-inner text-[10px] font-mono">
            <span
              className={`w-2 h-2 rounded-full transition-all duration-300 ${
                isAlive
                  ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                  : 'bg-rose-500 shadow-[0_0_8px_#f43f5e] animate-pulse'
              }`}
            />
            <span className="text-[#8e99ae] font-medium tracking-wider uppercase">
              {isAlive ? sessionName : 'NO SESSION'}
            </span>
          </div>

          {/* Demo Mode Button / Badge */}
          <button
            onClick={onToggleDemo}
            title={isDemoMode ? 'Stop Demo Showcase [D]' : 'Start Demo Showcase [D]'}
            className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-mono font-bold tracking-wider uppercase border transition-all ${
              isDemoMode
                ? 'bg-amber-500/20 border-amber-400 text-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.5)] animate-pulse'
                : 'bg-[#121620] border-[#2a3449] text-[#718096] hover:text-[#cbd5e1] hover:border-[#4a5568]'
            }`}
          >
            {isDemoMode ? <Square className="w-2.5 h-2.5 fill-amber-300" /> : <Play className="w-2.5 h-2.5 fill-current" />}
            <span>DEMO</span>
          </button>
        </div>

        {/* Window controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={onToggleAlwaysOnTop}
            title={alwaysOnTop ? 'Always on Top: ON' : 'Always on Top: OFF'}
            className={`p-1 rounded-md transition-colors ${
              alwaysOnTop
                ? 'text-cyan-400 bg-cyan-950/40 border border-cyan-500/30'
                : 'text-[#6c757d] hover:text-[#e0e0e0] hover:bg-[#1f242e]'
            }`}
          >
            <Pin className="w-3.5 h-3.5 transform -rotate-45" />
          </button>

          <button
            onClick={onToggleSound}
            title={soundMuted ? 'Sound Muted' : 'Sound Enabled'}
            className="p-1 rounded-md text-[#6c757d] hover:text-[#e0e0e0] hover:bg-[#1f242e] transition-colors"
          >
            {soundMuted ? (
              <VolumeX className="w-3.5 h-3.5 text-rose-400" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
            )}
          </button>

          <button
            onClick={onOpenSettings}
            title="Settings & Model Config"
            className="p-1 rounded-md text-[#6c757d] hover:text-[#e0e0e0] hover:bg-[#1f242e] transition-colors"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => tmuxClient.minimize()}
            title="Minimize"
            className="p-1 rounded-md text-[#6c757d] hover:text-[#e0e0e0] hover:bg-[#1f242e] transition-colors ml-1"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => tmuxClient.close()}
            title="Close"
            className="p-1 rounded-md text-[#6c757d] hover:text-rose-400 hover:bg-rose-950/40 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Engraved Metallic Title Plate */}
      <div className="relative py-1 flex items-center justify-center">
        <div className="engraved-title-container text-center">
          <h1 className="engraved-text text-base font-extrabold tracking-[0.22em] uppercase font-['Chakra_Petch']">
            GEMINI SHIFT
          </h1>
          <div className="text-[8.5px] tracking-[0.3em] font-mono text-[#586376] uppercase -mt-0.5">
            MANUAL MODEL SELECTOR
          </div>
        </div>
      </div>
    </header>
  );
}
