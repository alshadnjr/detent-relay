import React, { useState, useEffect, useCallback, useRef } from 'react';
import EngravedHeader from './components/EngravedHeader';
import LcdGauge from './components/LcdGauge';
import ShifterGate from './components/ShifterGate';
import GearLabels from './components/GearLabels';
import SettingsModal from './components/SettingsModal';
import { tmuxClient } from './utils/tmuxClient';
import { soundEngine } from './audio/soundEffects';
import './App.css';

export default function App() {
  const [currentGear, setCurrentGear] = useState('4'); // Default to Auto / 4
  const [config, setConfig] = useState(null);
  const [tmuxStatus, setTmuxStatus] = useState(null);
  const [isShifting, setIsShifting] = useState(false);
  const [alwaysOnTop, setAlwaysOnTop] = useState(true);
  const [soundMuted, setSoundMuted] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);

  const demoIntervalRef = useRef(null);

  // Load initial config and tmux status
  useEffect(() => {
    const init = async () => {
      const cfg = await tmuxClient.getModelsConfig();
      setConfig(cfg);
      if (cfg?.soundEnabled === false) {
        soundEngine.setMuted(true);
        setSoundMuted(true);
      }

      const appState = await tmuxClient.getAppState();
      if (appState?.isDemoMode) {
        setIsDemoMode(true);
      }

      const initialStatus = await tmuxClient.getStatus();
      setTmuxStatus(initialStatus);

      // Map detected active model to gear if applicable
      if (initialStatus?.activeModel && cfg?.gears) {
        const foundGear = Object.entries(cfg.gears).find(
          ([_, g]) =>
            g.modelId === initialStatus.activeModel ||
            g.name.toLowerCase() === initialStatus.activeModel.toLowerCase()
        );
        if (foundGear) {
          setCurrentGear(foundGear[0]);
        }
      }
    };
    init();

    // Subscribe to background status updates
    const unsubscribe = tmuxClient.subscribe((updatedStatus) => {
      setTmuxStatus((prev) => ({
        ...prev,
        ...updatedStatus,
      }));
    });

    return () => unsubscribe();
  }, []);

  // Main Gear Shifting Action
  const handleSelectGear = useCallback(
    async (gearKey) => {
      if (gearKey === 'N') {
        setCurrentGear('N');
        soundEngine.playNeutral();
        return;
      }

      const gearConfig = config?.gears?.[gearKey];
      if (!gearConfig) return;

      // Visual and immediate multi-layered audio feedback
      setCurrentGear(gearKey);
      soundEngine.playShift(gearKey);
      setIsShifting(true);

      // Execute shift in tmux
      const result = await tmuxClient.shiftGear(gearKey);

      setTimeout(() => {
        setIsShifting(false);
      }, 500);

      if (!result?.success) {
        soundEngine.playError();
      } else {
        soundEngine.playSyncBeep();
      }
    },
    [config]
  );

  // Automated Demo Mode Cycle (Showcase Loop)
  useEffect(() => {
    if (!isDemoMode) {
      if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);
      return;
    }

    const demoCycle = ['1', '2', '3', '4', 'R'];
    let index = 0;

    // Shift to first gear immediately
    handleSelectGear(demoCycle[0]);

    demoIntervalRef.current = setInterval(() => {
      index = (index + 1) % demoCycle.length;
      handleSelectGear(demoCycle[index]);
    }, 2400);

    return () => {
      if (demoIntervalRef.current) clearInterval(demoIntervalRef.current);
    };
  }, [isDemoMode, handleSelectGear]);

  // Global Keyboard Shortcuts (1-4, R, N, D, M)
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ignore keystrokes when typing inside inputs
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) {
        if (e.key === 'Escape') setIsSettingsOpen(false);
        return;
      }

      if (e.key === 'Escape') {
        if (isSettingsOpen) {
          setIsSettingsOpen(false);
          return;
        }
      }

      const key = e.key.toUpperCase();
      if (['1', '2', '3', '4', 'R'].includes(key)) {
        e.preventDefault();
        setIsDemoMode(false); // Manually shifting stops demo mode
        handleSelectGear(key);
      } else if (key === 'N') {
        e.preventDefault();
        setIsDemoMode(false);
        handleSelectGear('N');
      } else if (key === 'D') {
        e.preventDefault();
        setIsDemoMode((prev) => !prev);
      } else if (key === 'M') {
        e.preventDefault();
        const newMuted = !soundEngine.isMuted();
        soundEngine.setMuted(newMuted);
        setSoundMuted(newMuted);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSelectGear, isSettingsOpen]);

  const handleToggleSound = () => {
    const newMuted = !soundMuted;
    setSoundMuted(newMuted);
    soundEngine.setMuted(newMuted);
  };

  const handleToggleAlwaysOnTop = async () => {
    const next = !alwaysOnTop;
    const actual = await tmuxClient.setAlwaysOnTop(next);
    setAlwaysOnTop(actual);
  };

  const handleSaveConfig = async (newConfig) => {
    const res = await tmuxClient.saveModelsConfig(newConfig);
    if (res?.success) {
      setConfig(newConfig);
    }
    return res;
  };

  const activeGearConfig = config?.gears?.[currentGear];

  return (
    <div className="flex flex-col items-center justify-between w-full h-full min-h-[620px] max-w-[380px] mx-auto rounded-2xl bg-gradient-to-b from-[#131720] via-[#0d1017] to-[#07090e] border border-[#2b3345] shadow-[0_20px_50px_rgba(0,0,0,0.95)] overflow-hidden text-slate-100 relative">
      {/* Carbon Fiber Background Pattern */}
      <div className="carbon-bg absolute inset-0 pointer-events-none opacity-20" />

      {/* Top Header Plate with Engraved Title & Window Controls */}
      <EngravedHeader
        isAlive={tmuxStatus?.isAlive ?? false}
        sessionName={tmuxStatus?.session || config?.defaultSession || 'detent0'}
        alwaysOnTop={alwaysOnTop}
        onToggleAlwaysOnTop={handleToggleAlwaysOnTop}
        soundMuted={soundMuted}
        onToggleSound={handleToggleSound}
        onOpenSettings={() => setIsSettingsOpen(true)}
        isDemoMode={isDemoMode}
        onToggleDemo={() => setIsDemoMode((prev) => !prev)}
      />

      {/* Skeuomorphic Digital LCD Gauge */}
      <LcdGauge
        currentGear={currentGear}
        gearConfig={activeGearConfig}
        tmuxStatus={tmuxStatus}
        isShifting={isShifting}
      />

      {/* Chrome Shift Gate & 3D Interactive Knob */}
      <ShifterGate
        currentGear={currentGear}
        onSelectGear={handleSelectGear}
        gearsConfig={config?.gears || {}}
      />

      {/* Bottom Tactile Gear Badges & Hotkeys */}
      <GearLabels
        currentGear={currentGear}
        gearsConfig={config?.gears || {}}
        onSelectGear={handleSelectGear}
      />

      {/* Bottom Bezel Rim */}
      <div className="w-full pb-2 px-4 flex items-center justify-between text-[8px] font-mono text-[#434e63] border-t border-[#1a202c]">
        <span>DETENT-RELAY v{__APP_VERSION__}</span>
        <span className="tracking-widest">DRAG • KEYS 1-4, R • DEMO [D]</span>
      </div>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        config={config || {}}
        onSaveConfig={handleSaveConfig}
      />
    </div>
  );
}
