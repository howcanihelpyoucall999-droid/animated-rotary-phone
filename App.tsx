import React, { useState, useEffect } from 'react';
import { EditorState, PRESET_SIZES, ModelProgress } from './types';
import { loadModels, removeBackground, enhanceImageWithRealESRGAN } from './utils/onnxHelper';
import UploadZone from './components/UploadZone';
import EditorZone from './components/EditorZone';
import PrintSheetZone from './components/PrintSheetZone';
import AiProgress from './components/AiProgress';
import {
  ShieldCheck, Sparkles, Camera
} from 'lucide-react';

const INITIAL_EDITOR_STATE: EditorState = {
  scale: 1.0,
  panX: 0,
  panY: 0,
  rotation: 0,
  backgroundColor: '#FFFFFF',
  selectedSize: PRESET_SIZES[0],
  customWidthMm: 35,
  customHeightMm: 45,
  gridCount: 8
};

export default function App() {
  const [activeStep, setActiveStep] = useState<'upload' | 'loading-models' | 'edit' | 'export'>('upload');
  const [selectedImageSrc, setSelectedImageSrc] = useState<string | null>(null);
  const [processedCanvas, setProcessedCanvas] = useState<HTMLCanvasElement | null>(null);
  const [croppedImageSrc, setCroppedImageSrc] = useState<string | null>(null);

  // Model states
  const [modelsLoaded, setModelsLoaded] = useState<boolean>(false);
  const [isModelLoading, setIsModelLoading] = useState<boolean>(false);
  const [modelProgress, setModelProgress] = useState<Record<string, ModelProgress>>({});
  const [modelError, setModelError] = useState<string | null>(null);

  // Bg removal states
  const [isRemovingBg, setIsRemovingBg] = useState<boolean>(false);
  const [bgRemoveStage, setBgRemoveStage] = useState<string>('');

  const [editorState, setEditorState] = useState<EditorState>(INITIAL_EDITOR_STATE);

  // Initialize ONNX Web models lazyly
  const triggerModelLoading = async (): Promise<boolean> => {
    if (modelsLoaded) return true;

    setIsModelLoading(true);
    setActiveStep('loading-models');
    setModelError(null);

    try {
      await loadModels((progress) => {
        setModelProgress(progress);
      });
      setModelsLoaded(true);
      setIsModelLoading(false);
      return true;
    } catch (err: any) {
      console.error('Error loading AI models:', err);
      setModelError(err.message || 'Unknown network error. Failed to load Hugging Face models.');
      setIsModelLoading(false);
      return false;
    }
  };

  // Run AI pipeline once an image is uploaded or loaded from samples
  const handleImageSelected = async (imageSrc: string) => {
    setSelectedImageSrc(imageSrc);

    // 1. Ensure models are loaded
    const loaded = await triggerModelLoading();
    if (!loaded) return;

    // 2. Start Background Removal
    setIsRemovingBg(true);
    setBgRemoveStage('Loading image into canvas...');

    try {
      // Load image into an HTMLImageElement
      const img = new Image();
      img.crossOrigin = 'anonymous'; // critical to avoid CORS issues on sample portraits
      img.src = imageSrc;

      img.onload = async () => {
        try {
          const transparentCanvas = await removeBackground(img, (stage) => {
            setBgRemoveStage(stage);
          });

          // Automatically enhance the transparent portrait using the RyzenAI RealESRGAN model
          const enhancedCanvas = await enhanceImageWithRealESRGAN(transparentCanvas, (stage) => {
            setBgRemoveStage(`Auto-Enhancer: ${stage}`);
          });

          setProcessedCanvas(enhancedCanvas);
          setIsRemovingBg(false);
          setActiveStep('edit');

          // Trigger auto align immediately for optimal start position
          setTimeout(() => {
            const autoBtn = document.getElementById('auto-align-btn');
            if (autoBtn) autoBtn.click();
          }, 300);
        } catch (err: any) {
          console.error('Failed background extraction or auto-enhancement:', err);
          alert(`Processing failed: ${err.message || err}. Transitioning to manual editor anyway.`);
          // If background removal or enhancement fails, create a standard canvas drawn directly to allow manual adjustments
          const failCanvas = document.createElement('canvas');
          failCanvas.width = img.naturalWidth || 1024;
          failCanvas.height = img.naturalHeight || 1024;
          const ctx = failCanvas.getContext('2d')!;
          ctx.drawImage(img, 0, 0);
          setProcessedCanvas(failCanvas);
          setIsRemovingBg(false);
          setActiveStep('edit');
        }
      };

      img.onerror = () => {
        setIsRemovingBg(false);
        setActiveStep('upload');
        alert('Could not load image source properly. Try another file.');
      };
    } catch (err: any) {
      console.error(err);
      setIsRemovingBg(false);
      setActiveStep('upload');
    }
  };

  // Reset current session to home upload
  const handleReset = () => {
    setSelectedImageSrc(null);
    setProcessedCanvas(null);
    setCroppedImageSrc(null);
    setEditorState(INITIAL_EDITOR_STATE);
    setActiveStep('upload');
  };

  return (
    <div className="min-h-screen bg-[#050505] flex flex-col font-sans text-[#f5f3ff] relative" id="main-app">
      {/* Ambient global backdrop gradient — sits beneath everything, always visible */}
      <div className="fixed inset-0 pointer-events-none -z-10">
        <div className="absolute inset-0 bg-[#050505]" />
        <div className="ambient-glow w-[560px] h-[560px] bg-violet-600/20 top-[-140px] left-[-120px]" />
        <div className="ambient-glow w-[480px] h-[480px] bg-fuchsia-500/10 bottom-[-160px] right-[-100px]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(139,92,246,0.12),transparent)]" />
      </div>

      {/* Top Navigation — glass, minimal, premium */}
      <header className="h-16 glass-panel flex items-center justify-between px-6 md:px-12 shrink-0 sticky top-0 z-50" id="main-header">
        <div className="w-full max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-gradient-to-br from-violet-500 to-violet-700 shadow-[0_0_20px_-4px_rgba(139,92,246,0.7)]" id="brand-logo">
              <Camera className="w-4.5 h-4.5 text-white stroke-[2.5px]" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight leading-none text-[#f5f3ff]">
                Passport AI <span className="text-violet-400">Maker</span>
              </h1>
              <p className="text-[9px] text-[#7a7488] font-bold tracking-[0.2em] uppercase mt-1">Professional Edition</p>
            </div>
          </div>

          {/* Workflow Steps Indicator */}
          <div className="hidden md:flex items-center gap-5 text-xs font-bold">
            <div className={`flex items-center gap-2 transition-colors ${activeStep === 'upload' ? 'text-violet-300' : 'text-[#7a7488]'}`}>
              <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold border transition-all ${activeStep === 'upload' ? 'bg-violet-600 text-white border-violet-500 shadow-[0_0_12px_-2px_rgba(139,92,246,0.8)]' : 'bg-white/5 border-white/10 text-[#7a7488]'}`}>1</div>
              <span>Upload Image</span>
            </div>
            <div className="w-4 h-px bg-white/10" />
            <div className={`flex items-center gap-2 transition-colors ${activeStep === 'edit' || activeStep === 'loading-models' ? 'text-violet-300' : 'text-[#7a7488]'}`}>
              <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold border transition-all ${activeStep === 'edit' || activeStep === 'loading-models' ? 'bg-violet-600 text-white border-violet-500 shadow-[0_0_12px_-2px_rgba(139,92,246,0.8)]' : 'bg-white/5 border-white/10 text-[#7a7488]'}`}>2</div>
              <span>AI Background & Align</span>
            </div>
            <div className="w-4 h-px bg-white/10" />
            <div className={`flex items-center gap-2 transition-colors ${activeStep === 'export' ? 'text-violet-300' : 'text-[#7a7488]'}`}>
              <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold border transition-all ${activeStep === 'export' ? 'bg-violet-600 text-white border-violet-500 shadow-[0_0_12px_-2px_rgba(139,92,246,0.8)]' : 'bg-white/5 border-white/10 text-[#7a7488]'}`}>3</div>
              <span>Export Result</span>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <span className="hidden sm:flex items-center gap-1.5 font-bold text-[#b9b3cc] bg-white/5 border border-white/10 py-1.5 px-3 rounded-full">
              <span className={`w-2 h-2 rounded-full ${modelsLoaded ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]' : 'bg-violet-400 animate-pulse shadow-[0_0_8px_rgba(139,92,246,0.8)]'}`}></span>
              {modelsLoaded ? 'Local AI Active' : 'AI Engine Ready'}
            </span>
          </div>
        </div>
      </header>

      {/* Main Container Wrapper */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 md:px-12 py-8 flex flex-col justify-center relative z-10">
        {/* Step 1: Upload portrait */}
        {activeStep === 'upload' && (
          <UploadZone
            onImageSelected={handleImageSelected}
            isProcessing={isRemovingBg}
            processingStage={bgRemoveStage}
          />
        )}

        {/* Loading/Initializing Local AI Models */}
        {activeStep === 'loading-models' && (
          <AiProgress
            progress={modelProgress}
            error={modelError}
            onRetry={handleReset}
          />
        )}

        {/* Step 2: Crop, Zoom, and customize background colors */}
        {activeStep === 'edit' && processedCanvas && (
          <EditorZone
            originalImage={new Image()} // Placeholder, not strictly utilized in canvas drawing
            processedCanvas={processedCanvas}
            editorState={editorState}
            setEditorState={setEditorState}
            onNext={(croppedImg) => {
              setCroppedImageSrc(croppedImg);
              setActiveStep('export');
            }}
            onBack={handleReset}
          />
        )}

        {/* Step 3: Print grid page export */}
        {activeStep === 'export' && croppedImageSrc && (
          <PrintSheetZone
            croppedImageSrc={croppedImageSrc}
            editorState={editorState}
            onBack={() => setActiveStep('edit')}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 py-4 px-6 md:px-12 mt-12 text-center text-[#7a7488] text-xs relative z-10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3 font-semibold">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-violet-400" />
            <span>Secure &amp; Private — Your photos never leave your device.</span>
          </div>
          <div className="text-[11px] font-bold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-violet-400" />
            Powered by ONNX Runtime Web, Depth Anything V2, and Snap Matting.
          </div>
        </div>
      </footer>
    </div>
  );
}
