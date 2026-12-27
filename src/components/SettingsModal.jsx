import React, { useState, useEffect } from 'react';
import { X, Save, RefreshCw, Send, Sliders, CheckCircle2, AlertCircle } from 'lucide-react';
import { tmuxClient } from '../utils/tmuxClient';
import { soundEngine } from '../audio/soundEffects';

export default function SettingsModal({
  isOpen,
  onClose,
  config,
  onSaveConfig,
}) {
  const [formData, setFormData] = useState(config || {});
  const [testCmd, setTestCmd] = useState('/model');
  const [testStatus, setTestStatus] = useState(null);
  const [activeTab, setActiveTab] = useState('models');
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setFormData(config || {});
      setSaveError('');
    }
  }, [isOpen, config]);

  if (!isOpen) return null;

  const handleGearChange = (gearKey, field, value) => {
    setFormData((prev) => ({
      ...prev,
      gears: {
        ...prev.gears,
        [gearKey]: {
          ...prev.gears[gearKey],
          [field]: value,
        },
      },
    }));
  };

  const handleSave = async () => {
    const result = await onSaveConfig(formData);
    if (result?.success) {
      onClose();
    } else {
      setSaveError(result?.error || 'Could not save settings');
    }
  };

  const handleTestCommand = async () => {
    setTestStatus({ running: true });
    const res = await tmuxClient.sendCustomCommand(testCmd);
    if (res?.success) {
      setTestStatus({ success: true, message: `Sent: "${testCmd}"` });
    } else {
      setTestStatus({ success: false, message: res?.error || 'Failed to send command' });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-sm animate-fadeIn select-none">
      <div className="relative w-full max-w-sm rounded-2xl bg-[#10141d] border border-[#2d394e] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#1f2839] bg-gradient-to-r from-[#171e2c] to-[#10141d]">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyan-400" />
            <h2 className="font-['Chakra_Petch'] font-bold text-sm text-[#e2e8f0] uppercase tracking-wider">
              Shift Configuration
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-[#64748b] hover:text-white hover:bg-[#1e293b] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-[#1f2839] bg-[#0c0f17]">
          <button
            onClick={() => setActiveTab('models')}
            className={`flex-1 py-2 text-[11px] font-mono font-bold tracking-wider uppercase transition-colors ${
              activeTab === 'models'
                ? 'text-cyan-400 border-b-2 border-cyan-400 bg-[#141b27]'
                : 'text-[#64748b] hover:text-[#94a3b8]'
            }`}
          >
            Gears & Models
          </button>
          <button
            onClick={() => setActiveTab('session')}
            className={`flex-1 py-2 text-[11px] font-mono font-bold tracking-wider uppercase transition-colors ${
              activeTab === 'session'
                ? 'text-cyan-400 border-b-2 border-cyan-400 bg-[#141b27]'
                : 'text-[#64748b] hover:text-[#94a3b8]'
            }`}
          >
            Tmux & Test
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3.5 text-xs">
          {activeTab === 'models' ? (
            <div className="flex flex-col gap-3">
              <span className="text-[10px] text-[#64748b] font-mono">
                Edit gear assignments:
              </span>

              {Object.entries(formData?.gears || {}).map(([key, gear]) => (
                <div
                  key={key}
                  className="p-2.5 rounded-lg bg-[#0a0d13] border border-[#1b2333] flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-5 h-5 rounded-full flex items-center justify-center font-['Orbitron'] font-bold text-[10px]"
                        style={{ backgroundColor: gear.color, color: '#000' }}
                      >
                        {key}
                      </span>
                      <input
                        type="text"
                        value={gear.name}
                        onChange={(e) => handleGearChange(key, 'name', e.target.value)}
                        className="bg-transparent border-b border-[#2d394e] text-white font-bold text-xs px-1 focus:border-cyan-400 outline-none w-24"
                        placeholder="Name"
                      />
                    </div>
                    <input
                      type="text"
                      value={gear.tag}
                      onChange={(e) => handleGearChange(key, 'tag', e.target.value)}
                      className="bg-[#121824] rounded px-1.5 py-0.5 text-[9px] font-mono text-[#94a3b8] border border-[#1e293b] w-20 text-center uppercase"
                      placeholder="TAG"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] font-mono text-[#5b6e8f]">Model ID / Alias:</label>
                    <input
                      type="text"
                      value={gear.modelId}
                      onChange={(e) => {
                        const newModel = e.target.value;
                        handleGearChange(key, 'modelId', newModel);
                        handleGearChange(key, 'command', `/model set ${newModel}`);
                      }}
                      className="bg-[#121824] rounded px-2 py-1 text-[11px] font-mono text-cyan-300 border border-[#1e293b] focus:border-cyan-400 outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-mono text-[#64748b]">Default Tmux Session:</label>
                <input
                  type="text"
                  value={formData?.defaultSession ?? 'detent0'}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      defaultSession: e.target.value,
                      targetPane: `${e.target.value}:0.0`,
                    }))
                  }
                  className="bg-[#0a0d13] rounded px-2.5 py-1.5 text-xs font-mono text-[#cbd5e1] border border-[#1e293b] focus:border-cyan-400 outline-none"
                />
              </div>

              {/* Sound & Volume Settings */}
              <div className="p-3 rounded-lg bg-[#0a0d13] border border-[#1b2333] flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-mono text-[#64748b]">Mechanical Audio Volume:</label>
                  <span className="text-[10px] font-mono text-cyan-400 font-bold">
                    {Math.round(soundEngine.getVolume() * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  defaultValue={soundEngine.getVolume()}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    soundEngine.setVolume(v);
                  }}
                  onMouseUp={() => soundEngine.playShift('1')}
                  className="w-full accent-cyan-400 bg-[#1e293b] h-1.5 rounded-lg cursor-pointer"
                />
              </div>

              {/* Direct Command Tester */}
              <div className="p-3 rounded-lg bg-[#0a0d13] border border-[#1b2333] flex flex-col gap-2">
                <label className="text-[10px] font-mono text-[#64748b]">
                  Test tmux send-keys:
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={testCmd}
                    onChange={(e) => setTestCmd(e.target.value)}
                    className="flex-1 bg-[#121824] rounded px-2 py-1 text-xs font-mono text-white border border-[#1e293b] outline-none"
                    placeholder="/model set gemini-2.5-flash"
                  />
                  <button
                    onClick={handleTestCommand}
                    className="px-3 py-1 bg-cyan-600 hover:bg-cyan-500 text-white rounded text-xs font-mono flex items-center gap-1"
                  >
                    <Send className="w-3 h-3" /> Send
                  </button>
                </div>

                {testStatus && (
                  <div
                    className={`flex items-center gap-1.5 text-[10px] font-mono mt-1 ${
                      testStatus.success ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {testStatus.success ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : (
                      <AlertCircle className="w-3 h-3" />
                    )}
                    <span>{testStatus.message}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {saveError && (
          <p role="alert" className="px-4 py-2 text-[11px] font-mono text-rose-400 border-t border-[#1f2839]">
            Not saved: {saveError}
          </p>
        )}

        {/* Modal Footer */}
        <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-[#1f2839] bg-[#0d1017]">
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg text-xs font-mono text-[#94a3b8] hover:bg-[#1e293b] transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-1.5 rounded-lg text-xs font-mono font-bold bg-cyan-500 hover:bg-cyan-400 text-black flex items-center gap-1.5 transition-colors shadow-lg shadow-cyan-500/20"
          >
            <Save className="w-3.5 h-3.5" /> Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
