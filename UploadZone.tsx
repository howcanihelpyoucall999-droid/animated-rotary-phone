import React, { useState, useRef, useEffect, Suspense, lazy } from 'react';
import {
  Upload, Image as ImageIcon, Sparkles, Loader2,
  CheckCircle2, Camera, Shield, FileText, UserCheck, Eye
} from 'lucide-react';

// Lazy-load the Three.js crystal renderer — it's a purely decorative hero
// background, so it shouldn't block first paint or bloat the main bundle.
const CrystalBackground = lazy(() => import('./CrystalBackground'));

interface UploadZoneProps {
  onImageSelected: (imageSrc: string) => void;
  isProcessing: boolean;
  processingStage: string;
}

const SAMPLE_PORTRAITS = [
  {
    id: 'sample-female',
    name: 'Sample Woman',
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=400&auto=format&fit=crop',
    thumbnail: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=150&auto=format&fit=crop&q=60'
  },
  {
    id: 'sample-male',
    name: 'Sample Man',
    url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=400&auto=format&fit=crop',
    thumbnail: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=150&auto=format&fit=crop&q=60'
  },
  {
    id: 'sample-headshot',
    name: 'Sample Studio',
    url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=400&auto=format&fit=crop',
    thumbnail: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=150&auto=format&fit=crop&q=60'
  }
];

export default function UploadZone({ onImageSelected, isProcessing, processingStage }: UploadZoneProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [smoothProgress, setSmoothProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Smoothly interpolating progress percentage for local AI pipeline
  useEffect(() => {
    if (!isProcessing) {
      setSmoothProgress(0);
      return;
    }

    let target = 10;
    const stageLower = processingStage.toLowerCase();
    if (stageLower.includes('depth') || stageLower.includes('analyze') || stageLower.includes('stage 1')) {
      target = 42;
    } else if (stageLower.includes('silhouette') || stageLower.includes('extract') || stageLower.includes('stage 2')) {
      target = 74;
    } else if (stageLower.includes('refin') || stageLower.includes('hair') || stageLower.includes('stage 3')) {
      target = 92;
    } else if (stageLower.includes('final') || stageLower.includes('contrast')) {
      target = 98;
    }

    const interval = setInterval(() => {
      setSmoothProgress((prev) => {
        if (prev < target) {
          const step = Math.max(1, Math.min(3, Math.floor((target - prev) / 4)));
          return prev + step;
        } else if (prev < 99) {
          // Slow trickle while waiting for async model load/execution steps
          return prev + (Math.random() > 0.82 ? 1 : 0);
        }
        return prev;
      });
    }, 100);

    return () => clearInterval(interval);
  }, [isProcessing, processingStage]);

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file (PNG, JPG, JPEG, or WEBP).');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setError('File size too large. Please upload an image under 15MB.');
      return;
    }

    setError(null);
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        onImageSelected(e.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const loadSample = (url: string) => {
    setError(null);
    onImageSelected(url);
  };

  // Determine stage description text
  let friendlyText = "Preparing your passport photo...";
  if (smoothProgress >= 25 && smoothProgress < 50) {
    friendlyText = "Removing background...";
  } else if (smoothProgress >= 50 && smoothProgress < 75) {
    friendlyText = "Enhancing image quality...";
  } else if (smoothProgress >= 75) {
    friendlyText = "Finalizing high-resolution result...";
  }

  if (isProcessing) {
    return (
      <div id="processing-overlay" className="relative glass-card rounded-3xl p-8 md:p-12 glow-border text-center max-w-xl mx-auto w-full flex flex-col items-center justify-center min-h-[420px] animate-fadeInScale overflow-hidden">

        {/* Ambient inner glow */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(139,92,246,0.15),transparent_60%)] pointer-events-none" />

        {/* Animated Custom AI Scanner Core */}
        <div className="relative mb-8 w-24 h-24 flex items-center justify-center">
          {/* Pulsing Backlight */}
          <div className="absolute inset-0 bg-violet-500/20 rounded-full animate-ping duration-1000" />

          {/* outer spinning gradient ring */}
          <div className="absolute inset-0 rounded-full border-4 border-white/5 border-t-violet-400 animate-ringSpin" />

          {/* inner camera lens effect with camera icon */}
          <div className="w-16 h-16 bg-gradient-to-tr from-violet-950 to-black rounded-full flex items-center justify-center shadow-[0_0_24px_-4px_rgba(139,92,246,0.7)] border border-violet-500/30 relative overflow-hidden">
            <Camera className="w-7 h-7 text-violet-300 animate-pulse" />
            <div className="absolute inset-x-0 top-0 h-0.5 bg-violet-400 animate-bounce opacity-70" />
          </div>
        </div>

        {/* Phase progress percentage */}
        <div className="flex items-baseline gap-1 mb-1 relative">
          <span className="text-4xl font-extrabold text-white tracking-tight">{smoothProgress}%</span>
          <span className="text-violet-400 font-extrabold text-sm">COMPLETED</span>
        </div>

        {/* Smooth, active progress bar with a glowing orb */}
        <div className="w-full max-w-md bg-white/5 h-3 rounded-full overflow-hidden mb-6 relative border border-white/10 shadow-inner">
          <div
            className="h-full bg-gradient-to-r from-violet-600 via-violet-400 to-fuchsia-400 rounded-full transition-all duration-300 relative"
            style={{ width: `${smoothProgress}%` }}
          >
            {/* Glowing shine on progress edge */}
            <div className="absolute right-0 top-0 bottom-0 w-3 bg-white/50 blur-[2px] animate-pulse" />
          </div>
        </div>

        {/* Dynamic Friendly Stage Texts */}
        <div className="space-y-1 mb-6 relative">
          <h4 className="text-lg font-black text-white tracking-tight transition-all duration-300">
            {friendlyText}
          </h4>
          <p className="text-[#b9b3cc] text-xs max-w-sm mx-auto font-medium">
            Biometric-compliant edge analysis &amp; matting models are running locally. This process is 100% private.
          </p>
        </div>

        {/* Animated Checkboxes showing real working stages */}
        <div className="w-full max-w-sm bg-white/[0.03] rounded-2xl border border-white/10 p-4 text-left text-xs font-semibold text-[#b9b3cc] space-y-2.5 relative">
          <div className="flex items-center gap-2.5">
            <div className={`w-4 h-4 rounded-full flex items-center justify-center text-white ${smoothProgress >= 25 ? 'bg-violet-500 shadow-[0_0_8px_rgba(139,92,246,0.7)]' : 'border border-white/15 bg-white/5'}`}>
              {smoothProgress >= 25 ? '✓' : <Loader2 className="w-2.5 h-2.5 animate-spin text-[#7a7488]" />}
            </div>
            <span className={smoothProgress >= 25 ? 'text-white line-through opacity-50' : 'text-violet-300 animate-pulse'}>
              Preparing canvas &amp; face region...
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <div className={`w-4 h-4 rounded-full flex items-center justify-center text-white ${smoothProgress >= 50 ? 'bg-violet-500 shadow-[0_0_8px_rgba(139,92,246,0.7)]' : 'border border-white/15 bg-white/5'}`}>
              {smoothProgress >= 50 ? '✓' : smoothProgress >= 25 ? <Loader2 className="w-2.5 h-2.5 animate-spin text-violet-400" /> : <span className="w-1.5 h-1.5 bg-white/15 rounded-full" />}
            </div>
            <span className={smoothProgress >= 50 ? 'text-white line-through opacity-50' : smoothProgress >= 25 ? 'text-violet-300 animate-pulse' : 'text-[#7a7488]'}>
              Computing depth silhouette map...
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <div className={`w-4 h-4 rounded-full flex items-center justify-center text-white ${smoothProgress >= 75 ? 'bg-violet-500 shadow-[0_0_8px_rgba(139,92,246,0.7)]' : 'border border-white/15 bg-white/5'}`}>
              {smoothProgress >= 75 ? '✓' : smoothProgress >= 50 ? <Loader2 className="w-2.5 h-2.5 animate-spin text-violet-400" /> : <span className="w-1.5 h-1.5 bg-white/15 rounded-full" />}
            </div>
            <span className={smoothProgress >= 75 ? 'text-white line-through opacity-50' : smoothProgress >= 50 ? 'text-violet-300 animate-pulse' : 'text-[#7a7488]'}>
              Refining alpha edges &amp; hairs...
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <div className={`w-4 h-4 rounded-full flex items-center justify-center text-white ${smoothProgress >= 98 ? 'bg-violet-500 shadow-[0_0_8px_rgba(139,92,246,0.7)]' : 'border border-white/15 bg-white/5'}`}>
              {smoothProgress >= 98 ? '✓' : smoothProgress >= 75 ? <Loader2 className="w-2.5 h-2.5 animate-spin text-violet-400" /> : <span className="w-1.5 h-1.5 bg-white/15 rounded-full" />}
            </div>
            <span className={smoothProgress >= 98 ? 'text-white line-through opacity-50' : smoothProgress >= 75 ? 'text-violet-300 animate-pulse' : 'text-[#7a7488]'}>
              Enhancing facial detail contrast...
            </span>
          </div>
        </div>

        {/* Informative log ticker */}
        <div className="mt-5 text-[10px] font-mono text-[#7a7488] font-bold tracking-wider relative">
          ENGINE: {processingStage}
        </div>
      </div>
    );
  }

  return (
    <div id="upload-zone-wrapper" className="max-w-5xl mx-auto w-full space-y-8 animate-fadeIn">

      {/* Polished top hero section with rotating crystal background */}
      <div className="relative rounded-3xl border border-white/10 shadow-[0_0_60px_-20px_rgba(139,92,246,0.5)] flex flex-col md:flex-row items-center justify-between gap-6 overflow-hidden min-h-[220px] p-6 md:p-10">
        {/* Crystal 3D background layer — decorative, never blocks input */}
        <div className="absolute inset-0 -z-0">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_100%_at_70%_30%,rgba(20,10,35,0.4),#050505_75%)]" />
          <Suspense fallback={null}>
            <CrystalBackground />
          </Suspense>
          {/* Readability scrim so text/card content stays crisp above the crystal */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#050505]/85 via-[#050505]/55 to-transparent md:to-[#050505]/25" />
        </div>

        <div className="relative space-y-3 max-w-xl text-center md:text-left z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-400/30 text-violet-300 text-[10px] font-extrabold uppercase tracking-wider backdrop-blur-sm">
            <Sparkles className="w-3.5 h-3.5" /> High-Resolution Biometric Engine
          </div>
          <h2 className="text-2xl md:text-4xl font-black text-white tracking-tight leading-tight">
            Professional AI Passport Photo Editor
          </h2>
          <p className="text-[#c9c3dc] text-xs md:text-sm leading-relaxed font-medium max-w-md">
            Instantly erase backgrounds, auto-align your profile to official regulations, and generate a printable grid sheet right in your browser in seconds.
          </p>
        </div>

        {/* Action Button */}
        <button
          id="hero-upload-btn"
          onClick={triggerFileInput}
          className="relative z-10 shrink-0 bg-gradient-to-r from-violet-600 to-violet-500 hover:from-violet-500 hover:to-fuchsia-500 text-white py-3.5 px-7 rounded-2xl font-extrabold text-sm shadow-[0_0_24px_-6px_rgba(139,92,246,0.8)] hover:shadow-[0_0_36px_-4px_rgba(139,92,246,0.95)] active:scale-95 transition-all duration-300 flex items-center gap-2.5 cursor-pointer"
        >
          <Upload className="w-4.5 h-4.5 stroke-[2.5px]" />
          <span>Upload Portrait</span>
        </button>
      </div>

      {/* Main interactive upload and preview setup (Two Columns) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">

        {/* Left: Neat Upload Zone */}
        <div className="lg:col-span-7 flex flex-col space-y-4">
          <div className="text-xs font-bold text-[#7a7488] uppercase tracking-wider px-1">Upload Portrait</div>
          <div
            id="drag-drop-area"
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={triggerFileInput}
            className={`relative glass-card border-2 border-dashed rounded-3xl p-8 md:p-10 text-center cursor-pointer transition-all duration-300 flex flex-col items-center justify-center min-h-[300px] group ${
              isDragActive
                ? 'border-violet-400 bg-violet-500/[0.06] scale-[0.99] glow-border-strong'
                : 'border-white/15 hover:border-violet-400/60 hover:bg-white/[0.04] hover:glow-border'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />

            <div className="p-4 rounded-2xl bg-violet-500/10 text-violet-300 mb-4 border border-violet-400/20 group-hover:scale-110 group-hover:bg-violet-500/20 group-hover:shadow-[0_0_24px_-4px_rgba(139,92,246,0.6)] transition-all duration-300">
              <Upload className="w-8 h-8 stroke-[2.5px]" />
            </div>

            <h3 className="text-lg font-bold text-white tracking-tight">Upload Your Photo</h3>
            <p className="text-[#b9b3cc] text-xs mt-1.5 max-w-xs leading-relaxed font-medium">
              Drag and drop your file here, or <span className="text-violet-300 font-extrabold hover:underline">browse your computer</span>
            </p>

            <p className="text-[#7a7488] text-[10px] font-bold uppercase tracking-widest mt-4">
              Supports PNG, JPG, JPEG, and WEBP up to 15MB
            </p>

            {error && (
              <div className="absolute bottom-4 left-4 right-4 p-3 bg-rose-500/10 border border-rose-400/30 text-rose-300 rounded-xl text-xs font-semibold animate-shake backdrop-blur-sm">
                {error}
              </div>
            )}
          </div>

          {/* Sample Portraits Select Grid */}
          <div id="sample-images-section" className="glass-card rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-3.5">
              <ImageIcon className="w-4 h-4 text-violet-400" />
              <span className="text-xs font-bold text-[#7a7488] uppercase tracking-wider">No photo? Try a template:</span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {SAMPLE_PORTRAITS.map((sample) => (
                <button
                  key={sample.id}
                  id={`btn-${sample.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    loadSample(sample.url);
                  }}
                  className="group flex flex-col items-center gap-2 p-2 rounded-xl bg-white/[0.03] border border-white/10 hover:border-violet-400/50 hover:bg-white/[0.06] hover:glow-border active:scale-95 transition-all text-left cursor-pointer"
                >
                  <div className="w-full aspect-square rounded-lg overflow-hidden bg-white/5 border border-white/10 relative">
                    <img
                      src={sample.thumbnail}
                      alt={sample.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-violet-500/0 group-hover:bg-violet-500/15 transition-colors" />
                  </div>
                  <span className="text-[11px] font-bold text-[#c9c3dc] truncate w-full text-center group-hover:text-violet-300 transition-colors">
                    {sample.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Requirements Area (Trust & Preview Area) */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
          <div className="text-xs font-bold text-[#7a7488] uppercase tracking-wider px-1">Biometric Regulations</div>

          <div className="glass-card rounded-3xl p-6 flex-1 flex flex-col justify-between">
            <div className="space-y-5">
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 bg-violet-500/10 text-violet-300 rounded-lg flex items-center justify-center shrink-0 border border-violet-400/20 font-bold text-xs">
                  1
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">Perfect Alignment</h4>
                  <p className="text-[#b9b3cc] text-xs mt-0.5 leading-relaxed font-medium">
                    The camera coordinates must be aligned so that the eyes and chin lay perfectly centered inside standard biometric frames.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-7 h-7 bg-violet-500/10 text-violet-300 rounded-lg flex items-center justify-center shrink-0 border border-violet-400/20 font-bold text-xs">
                  2
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">Plain, Clean Background</h4>
                  <p className="text-[#b9b3cc] text-xs mt-0.5 leading-relaxed font-medium">
                    Official rules require a uniform off-white, light gray, or blue backdrop with absolutely zero noise or patterns.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-7 h-7 bg-violet-500/10 text-violet-300 rounded-lg flex items-center justify-center shrink-0 border border-violet-400/20 font-bold text-xs">
                  3
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">Facial Clarity &amp; Contrast</h4>
                  <p className="text-[#b9b3cc] text-xs mt-0.5 leading-relaxed font-medium">
                    Facial details must remain sharp and crisp. Over-compressed or blurry portrait edges will fail official passport verification scans.
                  </p>
                </div>
              </div>
            </div>

            {/* Simulated Live Passport Requirement Checklist */}
            <div className="mt-6 pt-5 border-t border-white/10">
              <div className="bg-white/[0.03] rounded-2xl border border-white/10 p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between font-bold text-white pb-1 border-b border-white/10 mb-1">
                  <span className="flex items-center gap-1.5"><UserCheck className="w-4 h-4 text-violet-400" /> Biometric Check</span>
                  <span className="text-[10px] text-emerald-400 tracking-wider">READY TO PROCESS</span>
                </div>
                <div className="flex items-center gap-2 text-[#c9c3dc] font-semibold">
                  <span className="w-1.5 h-1.5 bg-violet-400 rounded-full shadow-[0_0_6px_rgba(139,92,246,0.8)]" />
                  <span>Face centered &amp; forward-facing</span>
                </div>
                <div className="flex items-center gap-2 text-[#c9c3dc] font-semibold">
                  <span className="w-1.5 h-1.5 bg-violet-400 rounded-full shadow-[0_0_6px_rgba(139,92,246,0.8)]" />
                  <span>Neutral expression &amp; eyes fully open</span>
                </div>
                <div className="flex items-center gap-2 text-[#c9c3dc] font-semibold">
                  <span className="w-1.5 h-1.5 bg-violet-400 rounded-full shadow-[0_0_6px_rgba(139,92,246,0.8)]" />
                  <span>Good lighting, no heavy shadows</span>
                </div>
              </div>
            </div>
          </div>

          {/* Secure Guarantee */}
          <div className="p-4 bg-violet-500/[0.06] rounded-2xl border border-dashed border-violet-400/25 flex items-center gap-3">
            <Shield className="w-5 h-5 text-violet-400 shrink-0" />
            <p className="text-xs text-[#b9b3cc] leading-relaxed font-semibold">
              <span className="text-white">Biometric Confidentiality:</span> Photo matting and cropping operations occur entirely inside your browser. No portraits are uploaded to any backend.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
