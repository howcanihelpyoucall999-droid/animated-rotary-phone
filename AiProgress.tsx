import React from 'react';
import { ModelProgress } from '../types';
import { Cpu, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';

interface AiProgressProps {
  progress: Record<string, ModelProgress>;
  error: string | null;
  onRetry: () => void;
}

export default function AiProgress({ progress, error, onRetry }: AiProgressProps) {
  const models = Object.entries(progress);

  // Calculate total progress percentage
  const totalLoaded = models.reduce((acc, [_, m]) => acc + m.loaded, 0);
  const totalBytes = models.reduce((acc, [_, m]) => acc + m.total, 0);
  const overallPercentage = totalBytes > 0 ? Math.round((totalLoaded / totalBytes) * 100) : 0;

  const isDownloading = models.some(([_, m]) => m.status === 'downloading');
  const isCompiling = models.some(([_, m]) => m.status === 'compiling');

  return (
    <div id="ai-progress-container" className="glass-card rounded-3xl p-6 md:p-8 glow-border max-w-xl mx-auto w-full animate-fadeInScale">
      <div className="text-center mb-6">
        <div className="inline-flex p-3 rounded-2xl bg-violet-500/10 text-violet-300 mb-4 animate-pulse border border-violet-400/25">
          <Cpu className="w-8 h-8 stroke-[2px]" id="ai-progress-icon" />
        </div>
        <h3 className="text-xl font-extrabold text-white tracking-tight">Initializing Local Biometric AI</h3>
        <p className="text-[#b9b3cc] text-xs mt-1.5 max-w-sm mx-auto leading-relaxed font-semibold">
          {isDownloading && 'Downloading models to your browser. This happens only once and will be cached.'}
          {isCompiling && 'Compiling neural networks for safe local WebGL execution...'}
          {!isDownloading && !isCompiling && 'Setting up AI inference engines...'}
        </p>
      </div>

      {/* Overall Progress Bar */}
      <div className="mb-8 bg-white/[0.03] p-5 rounded-2xl border border-white/10">
        <div className="flex justify-between text-xs font-bold text-[#c9c3dc] mb-2">
          <span>Overall Neural Engine setup</span>
          <span className="text-violet-300 font-extrabold">{overallPercentage}%</span>
        </div>
        <div className="w-full h-2.5 bg-white/5 rounded-full overflow-hidden shadow-inner relative border border-white/5">
          <div
            className="h-full bg-gradient-to-r from-violet-600 via-violet-400 to-fuchsia-400 transition-all duration-300 rounded-full"
            style={{ width: `${overallPercentage}%` }}
          />
        </div>
        <div className="flex justify-between items-center mt-3 text-[11px] text-[#7a7488]">
          <span className="font-bold">{(totalLoaded / 1024 / 1024).toFixed(1)} MB / {(totalBytes / 1024 / 1024).toFixed(1)} MB</span>
          <span className="flex items-center gap-1 font-bold text-violet-300">
            <Loader2 className="w-3 h-3 animate-spin" /> Runs 100% offline
          </span>
        </div>
      </div>

      {/* Individual Model Rows */}
      <div className="space-y-3">
        {models.map(([key, model]) => {
          const pct = model.total > 0 ? Math.round((model.loaded / model.total) * 100) : 0;
          return (
            <div key={key} id={`model-row-${key}`} className="border border-white/10 rounded-xl p-3.5 bg-white/[0.02] hover:border-violet-400/30 hover:bg-white/[0.04] transition-all duration-200">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  {model.status === 'ready' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                  {model.status === 'error' && <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />}
                  {model.status === 'compiling' && <Loader2 className="w-4 h-4 animate-spin text-amber-400 shrink-0" />}
                  {model.status === 'downloading' && <Loader2 className="w-4 h-4 animate-spin text-violet-400 shrink-0" />}
                  {model.status === 'idle' && <div className="w-4 h-4 rounded-full border-2 border-white/15 shrink-0" />}

                  <span className="text-xs font-extrabold text-[#e6ddff]">{model.name}</span>
                </div>
                <span className="text-[10px] font-mono text-[#7a7488] capitalize font-bold">
                  {model.status === 'downloading' ? `${pct}%` : model.status}
                </span>
              </div>

              {model.status === 'downloading' && (
                <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-violet-400 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {error && (
        <div className="mt-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-400/30 text-rose-300 text-sm">
          <div className="flex gap-2 font-bold items-center mb-1">
            <AlertTriangle className="w-4 h-4" /> Setup Failed
          </div>
          <p className="text-xs text-rose-300/90 mb-3 leading-relaxed">{error}</p>
          <button
            id="retry-btn"
            onClick={onRetry}
            className="w-full py-3 bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white rounded-xl text-xs font-extrabold transition-colors shadow-sm cursor-pointer"
          >
            Retry Model Initialization
          </button>
        </div>
      )}
    </div>
  );
}
