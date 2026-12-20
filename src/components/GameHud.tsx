import { AlertTriangle, Camera, Coins, Pause, ShieldAlert, Siren } from 'lucide-react';
import { MISSION_MODE_LABELS } from '../game/missions';
import { CameraMode, HudSnapshot, InputState, MissionSpec } from '../game/types';
import { MiniMap } from './MiniMap';

interface GameHudProps {
  hud: HudSnapshot;
  mission: MissionSpec;
  showTouchControls: boolean;
  onToggleSiren: () => void;
  onCycleCamera: () => void;
  onPause: () => void;
  onTouchChange: (partial: Partial<InputState>) => void;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function cameraLabel(mode: CameraMode): string {
  if (mode === 'chase') return 'Chase';
  if (mode === 'close') return 'Close';
  return 'Hood';
}

export function GameHud({
  hud,
  mission,
  showTouchControls,
  onToggleSiren,
  onCycleCamera,
  onPause,
  onTouchChange,
}: GameHudProps) {
  const statusText =
    hud.pursuitStatus === 'ramming'
      ? 'Ramming Range'
      : hud.pursuitStatus === 'closing'
      ? 'Closing In'
      : hud.pursuitStatus === 'tracking'
      ? 'In Pursuit'
      : 'Suspect Escaping';

  const statusColor =
    hud.pursuitStatus === 'ramming'
      ? 'text-emerald-400'
      : hud.pursuitStatus === 'closing'
      ? 'text-sky-400'
      : hud.pursuitStatus === 'tracking'
      ? 'text-amber-400'
      : 'text-red-400';

  const progressBarColor =
    hud.pursuitStatus === 'ramming'
      ? 'bg-emerald-500'
      : hud.pursuitStatus === 'losing'
      ? 'bg-red-500'
      : 'bg-blue-500';

  const healthColor = hud.health > 50 ? 'bg-emerald-500' : hud.health > 25 ? 'bg-amber-500' : 'bg-red-500';
  const speedRatio = Math.min(1, hud.speedKmh / 210);
  const isLowTime = hud.timeLeft <= 20;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-5">
      {/* Damage edge flash (solid tint, no backdrop-filter) */}
      {hud.damageFlash > 0.04 && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(circle, rgba(220,38,38,0) 48%, rgba(220,38,38,${(hud.damageFlash * 0.48).toFixed(2)}) 100%)`,
          }}
        />
      )}

      {/* TOP BAR */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left: Mission info & Distance */}
        <div className="bg-[#0a0f18]/85 border border-white/12 rounded-lg px-3 py-2 sm:px-4 sm:py-2.5 max-w-[195px] sm:max-w-[268px]">
          <div className="text-[10px] sm:text-[11px] text-slate-400 truncate">
            #{mission.id} · {MISSION_MODE_LABELS[mission.mode]}
          </div>
          <div className="font-display text-xs sm:text-sm font-semibold text-white truncate">
            {mission.title}
          </div>
          <div className="flex items-center gap-2 text-[11px] sm:text-xs text-slate-300 mt-0.5">
            <span>Target</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num text-white font-bold">{hud.distanceToSuspect}m</span>
            {hud.mode === 'ram_blitz' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num text-amber-300 font-bold">
                  Rams {Math.min(hud.ramHits, hud.targetRams)}/{hud.targetRams}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Top-Center: Timer & Pursuit Progress Bar */}
        <div className="bg-[#0a0f18]/85 border border-white/12 rounded-lg px-3 py-2 sm:px-5 sm:py-2.5 min-w-[155px] sm:min-w-[270px] flex flex-col items-center">
          <div className="flex items-baseline gap-3 w-full justify-between">
            <span className={`font-display text-xs font-semibold whitespace-nowrap ${statusColor}`}>
              {statusText}
            </span>
            <span
              className={`font-mono-num text-base sm:text-xl font-bold tracking-tight ${
                isLowTime ? 'text-red-400' : 'text-white'
              }`}
            >
              {formatTime(hud.timeLeft)}
            </span>
          </div>
          <div className="w-full h-2 bg-white/12 rounded-sm overflow-hidden mt-1.5">
            <div
              className={`h-full transition-all duration-100 ${progressBarColor}`}
              style={{ width: `${Math.min(100, Math.max(0, hud.pursuitProgress))}%` }}
            />
          </div>
          <div className="flex items-center justify-between w-full mt-1 text-[10px] sm:text-[11px] text-slate-300">
            <span>{hud.mode === 'ram_blitz' ? 'Intercept' : hud.mode === 'shadow_track' ? 'Lock-On' : 'Pursuit'}</span>
            <span className="font-mono-num font-bold text-white">{hud.pursuitProgress}%</span>
          </div>
        </div>

        {/* Top-Right: Coins, Armor & Action Buttons */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto">
            <div className="hidden sm:flex items-center gap-1.5 bg-[#0a0f18]/85 border border-white/12 rounded-lg px-3 py-2 text-xs font-mono-num text-amber-300 font-bold">
              <Coins className="w-3.5 h-3.5" />
              <span>{hud.coins}</span>
            </div>

            <button
              type="button"
              onClick={onToggleSiren}
              title="Toggle Siren (H)"
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                hud.sirenOn
                  ? 'bg-red-600/90 border-red-400/50 text-white'
                  : 'bg-[#0a0f18]/85 border-white/12 text-slate-300 hover:text-white'
              }`}
            >
              <Siren className="w-4 h-4" />
              <span className="hidden sm:inline">{hud.sirenOn ? 'Siren On' : 'Siren Off'}</span>
            </button>

            <button
              type="button"
              onClick={onCycleCamera}
              title="Switch Camera (C)"
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg bg-[#0a0f18]/85 border border-white/12 text-slate-200 hover:text-white hover:border-white/25 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span className="hidden sm:inline">{cameraLabel(hud.cameraMode)}</span>
            </button>

            <button
              type="button"
              onClick={onPause}
              title="Pause (P / Esc)"
              className="flex items-center justify-center w-9 h-9 rounded-lg bg-[#0a0f18]/85 border border-white/12 text-slate-200 hover:text-white hover:border-white/25 transition-colors cursor-pointer shrink-0"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {/* Armor / Damage Bar */}
          <div className="bg-[#0a0f18]/85 border border-white/12 rounded-lg px-2.5 py-1.5 flex items-center gap-2 min-w-[122px] sm:min-w-[152px]">
            <ShieldAlert className={`w-3.5 h-3.5 shrink-0 ${hud.health < 35 ? 'text-red-400' : 'text-slate-300'}`} />
            <div className="flex-1 h-1.5 bg-white/12 rounded-sm overflow-hidden">
              <div className={`h-full transition-all duration-150 ${healthColor}`} style={{ width: `${hud.health}%` }} />
            </div>
            <span className="font-mono-num text-[11px] font-bold text-white w-8 text-right">{hud.health}%</span>
          </div>
        </div>
      </div>

      {/* CENTER-TOP HIT & SUSPENSE ALERT NOTIFICATIONS */}
      <div className="self-center flex flex-col items-center gap-2 -mt-auto mb-auto pt-3 max-w-md w-full px-2">
        {hud.twistAlert && (
          <div className="flex items-center gap-2.5 bg-red-950/92 border border-red-400/55 text-red-50 px-4 py-2 rounded-lg shadow-xl text-xs sm:text-sm font-medium text-center">
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
            <span>{hud.twistAlert}</span>
          </div>
        )}
        {hud.hitLabel && (
          <div className="font-display text-xl sm:text-2xl font-bold tracking-wider text-amber-300 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
            {hud.hitLabel}
          </div>
        )}
      </div>

      {/* BOTTOM AREA: Mini-map, Touch Controls, Speedometer */}
      <div className="flex flex-col gap-2">
        {/* Touch Controls Row (shown on touch devices or when enabled in Settings) */}
        {showTouchControls && (
          <div className="flex items-end justify-between w-full pointer-events-auto pb-1">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                aria-label="Steer Left"
                onPointerDown={() => onTouchChange({ left: true })}
                onPointerUp={() => onTouchChange({ left: false })}
                onPointerLeave={() => onTouchChange({ left: false })}
                onPointerCancel={() => onTouchChange({ left: false })}
                className="w-16 h-16 sm:w-18 sm:h-18 rounded-xl bg-[#0a0f18]/80 active:bg-blue-600/90 border border-white/20 text-white font-display text-2xl font-bold flex items-center justify-center touch-none"
              >
                &larr;
              </button>
              <button
                type="button"
                aria-label="Steer Right"
                onPointerDown={() => onTouchChange({ right: true })}
                onPointerUp={() => onTouchChange({ right: false })}
                onPointerLeave={() => onTouchChange({ right: false })}
                onPointerCancel={() => onTouchChange({ right: false })}
                className="w-16 h-16 sm:w-18 sm:h-18 rounded-xl bg-[#0a0f18]/80 active:bg-blue-600/90 border border-white/20 text-white font-display text-2xl font-bold flex items-center justify-center touch-none"
              >
                &rarr;
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                aria-label="Handbrake"
                onPointerDown={() => onTouchChange({ handbrake: true })}
                onPointerUp={() => onTouchChange({ handbrake: false })}
                onPointerLeave={() => onTouchChange({ handbrake: false })}
                onPointerCancel={() => onTouchChange({ handbrake: false })}
                className="w-14 h-14 rounded-xl bg-[#0a0f18]/80 active:bg-amber-500/90 border border-white/20 text-amber-300 text-xs font-display font-bold flex items-center justify-center touch-none"
              >
                Drift
              </button>
              <button
                type="button"
                aria-label="Brake"
                onPointerDown={() => onTouchChange({ backward: true })}
                onPointerUp={() => onTouchChange({ backward: false })}
                onPointerLeave={() => onTouchChange({ backward: false })}
                onPointerCancel={() => onTouchChange({ backward: false })}
                className="w-16 h-16 rounded-xl bg-red-950/85 active:bg-red-600 border border-red-400/35 text-red-100 text-xs font-display font-bold flex items-center justify-center touch-none"
              >
                Brake
              </button>
              <button
                type="button"
                aria-label="Accelerate"
                onPointerDown={() => onTouchChange({ forward: true })}
                onPointerUp={() => onTouchChange({ forward: false })}
                onPointerLeave={() => onTouchChange({ forward: false })}
                onPointerCancel={() => onTouchChange({ forward: false })}
                className="w-20 h-20 rounded-xl bg-blue-700/85 active:bg-blue-500 border border-blue-300/40 text-white text-sm font-display font-bold flex items-center justify-center touch-none"
              >
                Gas
              </button>
            </div>
          </div>
        )}

        {/* Bottom Instruments Row */}
        <div className="flex items-end justify-between gap-3">
          {/* Mini-map */}
          <div className="hidden sm:block">
            <MiniMap entities={hud.minimap} size={146} />
          </div>
          <div className="sm:hidden">
            <MiniMap entities={hud.minimap} size={96} />
          </div>

          {/* Subtle keyboard hint on desktop */}
          {!showTouchControls && (
            <div className="hidden md:flex items-center gap-3 text-[11px] text-slate-300 bg-[#0a0f18]/78 border border-white/10 rounded-md px-3.5 py-1.5 whitespace-nowrap">
              <span><strong className="text-white">WASD / Arrows</strong> Drive</span>
              <span aria-hidden="true">·</span>
              <span><strong className="text-white">Space</strong> Handbrake</span>
              <span aria-hidden="true">·</span>
              <span><strong className="text-white">H</strong> Siren</span>
              <span aria-hidden="true">·</span>
              <span><strong className="text-white">C</strong> Camera</span>
            </div>
          )}

          {/* Speedometer */}
          <div className="bg-[#0a0f18]/88 border border-white/12 rounded-lg px-4 py-2.5 sm:px-5 sm:py-3 min-w-[138px] sm:min-w-[178px] flex flex-col items-end">
            <div className="flex items-baseline gap-2">
              <span className="font-mono-num text-3xl sm:text-5xl font-bold leading-none text-white">
                {hud.speedKmh}
              </span>
              <div className="flex flex-col items-start">
                <span className="font-display text-[11px] font-semibold text-slate-400">KM/H</span>
                <span className="font-mono-num text-xs font-bold text-amber-400">G{hud.gear}</span>
              </div>
            </div>
            {/* Speedometer bar gauge */}
            <div className="w-full h-1.5 bg-white/12 rounded-sm overflow-hidden mt-2">
              <div
                className={`h-full transition-all duration-75 ${
                  speedRatio > 0.85 ? 'bg-red-500' : speedRatio > 0.6 ? 'bg-amber-400' : 'bg-blue-500'
                }`}
                style={{ width: `${Math.round(speedRatio * 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
