import React, { useState } from 'react';
import { PassportSize, EditorState } from '../types';
import { jsPDF } from 'jspdf';
import {
  Download, Printer, ArrowLeft, Check, Sparkles,
  FileText, Image as ImageIcon, CheckCircle, Info, Move
} from 'lucide-react';

interface PrintSheetZoneProps {
  croppedImageSrc: string;
  editorState: EditorState;
  onBack: () => void;
}

export default function PrintSheetZone({
  croppedImageSrc,
  editorState,
  onBack
}: PrintSheetZoneProps) {
  const [gridCount, setGridCount] = useState<number>(8); // default to 8 photos
  const [isDownloading, setIsDownloading] = useState<string | null>(null);

  const isCustomSize = editorState.selectedSize.id === 'custom';
  const widthMm = isCustomSize ? editorState.customWidthMm : editorState.selectedSize.widthMm;
  const heightMm = isCustomSize ? editorState.customHeightMm : editorState.selectedSize.heightMm;

  // Grid layout options
  const layoutOptions = [
    { count: 4, cols: 2, rows: 2, label: '4 Photos', desc: 'Saves paper, large spacing' },
    { count: 6, cols: 3, rows: 2, label: '6 Photos', desc: 'Standard mini-grid' },
    { count: 8, cols: 4, rows: 2, label: '8 Photos (Recommended)', desc: 'Perfect density' },
    { count: 12, cols: 4, rows: 3, label: '12 Photos', desc: 'Max density, easy cutting' }
  ];

  const currentLayout = layoutOptions.find(o => o.count === gridCount) || layoutOptions[2];

  // Drag and reposition states
  const [gridOffset, setGridOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // Calculate grid preview positioning (A4 is 210mm x 297mm)
  const a4Width = 210;
  const a4Height = 297;
  const gapMm = 5;

  const totalGridWidth = currentLayout.cols * widthMm + (currentLayout.cols - 1) * gapMm;
  const totalGridHeight = currentLayout.rows * heightMm + (currentLayout.rows - 1) * gapMm;

  const startX = ((a4Width - totalGridWidth) / 2) + gridOffset.x;
  const startY = ((a4Height - totalGridHeight) / 2) + gridOffset.y;

  // Handle Drag/Move events for the A4 grid preview
  const handleDragStart = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDragging(true);
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    setDragStart({ x: clientX, y: clientY });
  };

  const handleDragMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDragging) return;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const dx = clientX - dragStart.x;
    const dy = clientY - dragStart.y;

    const paperElement = document.getElementById('paper-container');
    const scale = paperElement ? 210 / paperElement.clientWidth : 0.54;

    const dxMm = dx * scale;
    const dyMm = dy * scale;

    setGridOffset(prev => {
      const newX = prev.x + dxMm;
      const newY = prev.y + dyMm;

      const maxOffsetX = (a4Width - totalGridWidth) / 2 - 5;
      const minOffsetX = -((a4Width - totalGridWidth) / 2 - 5);
      const maxOffsetY = (a4Height - totalGridHeight) / 2 - 5;
      const minOffsetY = -((a4Height - totalGridHeight) / 2 - 15);

      return {
        x: Math.max(minOffsetX, Math.min(maxOffsetX, newX)),
        y: Math.max(minOffsetY, Math.min(maxOffsetY, newY))
      };
    });

    setDragStart({ x: clientX, y: clientY });
  };

  const handleDragEnd = () => {
    setIsDragging(false);
  };

  const handleNudge = (direction: 'left' | 'right' | 'up' | 'down') => {
    setGridOffset(prev => {
      let dx = 0;
      let dy = 0;
      if (direction === 'left') dx = -1.5;
      else if (direction === 'right') dx = 1.5;
      else if (direction === 'up') dy = -1.5;
      else if (direction === 'down') dy = 1.5;

      const newX = prev.x + dx;
      const newY = prev.y + dy;

      const maxOffsetX = (a4Width - totalGridWidth) / 2 - 5;
      const minOffsetX = -((a4Width - totalGridWidth) / 2 - 5);
      const maxOffsetY = (a4Height - totalGridHeight) / 2 - 5;
      const minOffsetY = -((a4Height - totalGridHeight) / 2 - 15);

      return {
        x: Math.max(minOffsetX, Math.min(maxOffsetX, newX)),
        y: Math.max(minOffsetY, Math.min(maxOffsetY, newY))
      };
    });
  };

  // Single photo download (PNG / JPG)
  const downloadSingle = (format: 'png' | 'jpeg') => {
    setIsDownloading(format);
    setTimeout(() => {
      const link = document.createElement('a');
      link.download = `passport_photo_${widthMm}x${heightMm}.${format}`;
      link.href = croppedImageSrc;
      link.click();
      setIsDownloading(null);
    }, 400);
  };

  // High-res A4 PDF generator
  const downloadPDF = async () => {
    setIsDownloading('pdf');
    await new Promise((resolve) => setTimeout(resolve, 300)); // allow spin to render

    try {
      // Create PDF in portrait mode, with millimeters as units, size A4
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      // Load image into jsPDF
      const img = new Image();
      img.src = croppedImageSrc;

      img.onload = () => {
        // Draw arranged photos onto PDF canvas
        for (let r = 0; r < currentLayout.rows; r++) {
          for (let c = 0; c < currentLayout.cols; c++) {
            const x = startX + c * (widthMm + gapMm);
            const y = startY + r * (heightMm + gapMm);

            // Draw Photo
            pdf.addImage(img, 'PNG', x, y, widthMm, heightMm);

            // Draw thin grey cut lines (corners)
            pdf.setDrawColor(200, 200, 200);
            pdf.setLineWidth(0.1);

            // Corner ticks (lengths of 3mm)
            const tick = 3;
            // Top Left corner ticks
            pdf.line(x - 1, y, x - 1 - tick, y);
            pdf.line(x, y - 1, x, y - 1 - tick);

            // Top Right corner ticks
            pdf.line(x + widthMm + 1, y, x + widthMm + 1 + tick, y);
            pdf.line(x + widthMm, y - 1, x + widthMm, y - 1 - tick);

            // Bottom Left corner ticks
            pdf.line(x - 1, y + heightMm, x - 1 - tick, y + heightMm);
            pdf.line(x, y + heightMm + 1, x, y + heightMm + 1 + tick);

            // Bottom Right corner ticks
            pdf.line(x + widthMm + 1, y + heightMm, x + widthMm + 1 + tick, y + heightMm);
            pdf.line(x + widthMm, y + heightMm + 1, x + widthMm, y + heightMm + 1 + tick);
          }
        }

        // Add header information at the top (extremely high-end touch)
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8);
        pdf.setTextColor(150, 150, 150);
        pdf.text('Passport AI Photo Maker - High Resolution Print Sheet', 15, 12);
        pdf.text(`Photo Size: ${widthMm}x${heightMm} mm | Sheet Size: A4 (210x297 mm) | Print at 100% scale`, 15, 16);
        pdf.line(15, 19, 195, 19);

        // Save file
        pdf.save(`passport_print_sheet_${gridCount}_pack.pdf`);
        setIsDownloading(null);
      };
    } catch (err) {
      console.error('Error generating PDF:', err);
      setIsDownloading(null);
    }
  };

  // Generate cutting lines/crosshair array for preview grid
  const renderGridPreview = () => {
    const boxes = [];
    for (let r = 0; r < currentLayout.rows; r++) {
      for (let c = 0; c < currentLayout.cols; c++) {
        // Percentage coordinates inside A4 container
        const xPercent = (startX + c * (widthMm + gapMm)) / a4Width * 100;
        const yPercent = (startY + r * (heightMm + gapMm)) / a4Height * 100;
        const wPercent = widthMm / a4Width * 100;
        const hPercent = heightMm / a4Height * 100;

        boxes.push(
          <div
            key={`${r}-${c}`}
            className="absolute border border-slate-300 shadow-[0_1px_4px_rgba(0,0,0,0.06)] bg-white animate-fadeIn"
            style={{
              left: `${xPercent}%`,
              top: `${yPercent}%`,
              width: `${wPercent}%`,
              height: `${hPercent}%`,
            }}
          >
            <img
              src={croppedImageSrc}
              alt="Passport preview"
              className="w-full h-full object-cover"
            />

            {/* Cut markers indicators on corners of preview box */}
            <div className="absolute -top-1.5 -left-1.5 w-3 h-3 border-t border-l border-violet-400/70" />
            <div className="absolute -top-1.5 -right-1.5 w-3 h-3 border-t border-r border-violet-400/70" />
            <div className="absolute -bottom-1.5 -left-1.5 w-3 h-3 border-b border-l border-violet-400/70" />
            <div className="absolute -bottom-1.5 -right-1.5 w-3 h-3 border-b border-r border-violet-400/70" />
          </div>
        );
      }
    }
    return boxes;
  };

  return (
    <div id="print-sheet-zone" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start max-w-6xl mx-auto w-full animate-fadeIn">
      {/* Left Column: Interactive Page Preview */}
      <div className="lg:col-span-6 flex flex-col items-center">
        <div className="w-full flex items-center justify-between mb-4">
          <button
            id="back-editor-btn"
            onClick={onBack}
            className="flex items-center gap-1.5 text-xs font-semibold text-[#b9b3cc] hover:text-white transition-colors py-1.5 px-3 rounded-lg hover:bg-white/5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Adjust Crop &amp; Color
          </button>

          <span className="text-[10px] bg-white/5 text-[#c9c3dc] border border-white/10 px-2.5 py-1 rounded-full font-bold font-mono uppercase tracking-wide">
            A4 Print Preview (210 x 297 mm)
          </span>
        </div>

        {/* Outer shadow frame mimicking physical paper sheet — kept white, it IS the paper */}
        <div
          id="paper-container"
          className="relative bg-white aspect-[1/1.414] w-full max-w-[340px] md:max-w-[385px] shadow-[0_0_60px_-15px_rgba(139,92,246,0.5)] rounded-sm border border-white/20 overflow-hidden"
          style={{ padding: '4%' }}
        >
          {/* Header metadata layout on paper preview */}
          <div className="border-b border-slate-200 pb-1 mb-2 text-[6px] md:text-[7px] text-slate-400 font-mono flex justify-between uppercase font-bold">
            <span>Passport AI Photo Sheet</span>
            <span>Scale: 100% / No Margins</span>
          </div>

          {/* Actual grid content */}
          <div
            id="draggable-grid-area"
            onMouseDown={handleDragStart}
            onMouseMove={handleDragMove}
            onMouseUp={handleDragEnd}
            onMouseLeave={handleDragEnd}
            onTouchStart={handleDragStart}
            onTouchMove={handleDragMove}
            onTouchEnd={handleDragEnd}
            className={`relative w-full h-[94%] bg-slate-50/40 rounded border border-dashed border-slate-200 select-none overflow-hidden ${
              isDragging ? 'cursor-grabbing bg-violet-50/30' : 'cursor-grab hover:bg-slate-50/60'
            } transition-colors`}
            title="Drag to reposition photos on the A4 sheet"
          >
            {renderGridPreview()}
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[10px] text-[#7a7488] mt-4 max-w-xs text-center justify-center font-semibold">
          <Info className="w-3.5 h-3.5 shrink-0 text-violet-400" />
          <span>Cut ticks (orange lines) will print on final PDF document.</span>
        </div>
      </div>

      {/* Right Column: PDF Settings & Exporters */}
      <div className="lg:col-span-6 space-y-6">
        <div>
          <div className="text-[10px] font-bold text-violet-300 tracking-widest uppercase mb-1 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 stroke-[2.5px]" /> Step 3 of 3
          </div>
          <h2 className="text-xl font-black text-white tracking-tight">Print Layout &amp; Export</h2>
          <p className="text-[#b9b3cc] text-xs mt-1 font-semibold">Select sheet density, download individual photo cards, or generate a print-ready PDF document.</p>
        </div>

        {/* Single Photo Card Export */}
        <div id="single-export-card" className="glass-card rounded-2xl p-5 space-y-3.5">
          <label className="block text-xs font-bold text-[#7a7488] tracking-wider uppercase">Single Photo Download</label>
          <div className="grid grid-cols-2 gap-3">
            <button
              id="download-png-btn"
              onClick={() => downloadSingle('png')}
              disabled={isDownloading !== null}
              className="flex-1 py-3 bg-white/[0.02] border border-white/10 hover:border-violet-400/40 hover:bg-white/[0.05] active:scale-[0.98] transition-all rounded-xl text-[#e6ddff] font-bold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ImageIcon className="w-4 h-4 text-violet-400" />
              <span>Download PNG</span>
            </button>
            <button
              id="download-jpg-btn"
              onClick={() => downloadSingle('jpeg')}
              disabled={isDownloading !== null}
              className="flex-1 py-3 bg-white/[0.02] border border-white/10 hover:border-violet-400/40 hover:bg-white/[0.05] active:scale-[0.98] transition-all rounded-xl text-[#e6ddff] font-bold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download className="w-4 h-4 text-violet-400" />
              <span>Download JPG</span>
            </button>
          </div>
        </div>

        {/* Layout Density grid selection */}
        <div id="layout-grid-card" className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex justify-between items-center">
            <label className="block text-xs font-bold text-[#7a7488] tracking-wider uppercase">A4 Page Grid Count</label>
            <span className="text-[10px] font-mono text-violet-200 bg-violet-500/10 border border-violet-400/25 px-2.5 py-0.5 rounded-full font-extrabold">A4 Size Target</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {layoutOptions.map((layout) => (
              <button
                key={layout.count}
                id={`btn-layout-${layout.count}`}
                onClick={() => setGridCount(layout.count)}
                className={`p-3.5 rounded-xl border text-left flex flex-col justify-between transition-all duration-200 cursor-pointer ${
                  gridCount === layout.count
                    ? 'border-violet-400/60 bg-violet-500/10 text-white shadow-[0_0_20px_-8px_rgba(139,92,246,0.8)]'
                    : 'border-white/10 bg-white/[0.02] text-[#c9c3dc] hover:border-white/20 hover:bg-white/[0.05]'
                }`}
              >
                <div className="text-xs font-bold">{layout.label}</div>
                <div className="text-[10px] text-[#7a7488] mt-1 font-semibold">{layout.desc}</div>
                {gridCount === layout.count && (
                  <div className="self-end mt-2 text-violet-300">
                    <Check className="w-4 h-4 stroke-[3px]" />
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Nudge/Reposition controls card */}
        <div id="reposition-card" className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex justify-between items-center border-b border-white/10 pb-2">
            <label className="block text-xs font-black text-white tracking-wider uppercase flex items-center gap-1.5">
              <Move className="w-4 h-4 text-violet-400" /> Reposition Photos on A4
            </label>
            <button
              onClick={() => setGridOffset({ x: 0, y: 0 })}
              disabled={gridOffset.x === 0 && gridOffset.y === 0}
              className="text-[10px] text-violet-300 hover:text-violet-200 disabled:text-[#544f66] disabled:no-underline font-extrabold cursor-pointer hover:underline disabled:cursor-not-allowed"
            >
              Reset Position
            </button>
          </div>
          <p className="text-[11px] text-[#b9b3cc] font-semibold leading-relaxed">
            Drag the photo grid directly on the A4 page preview to position it, or use the nudge buttons below for fine-tuned precision alignment.
          </p>

          <div className="flex items-center justify-center gap-3 pt-1">
            <button
              onClick={() => handleNudge('left')}
              className="py-2.5 px-3.5 bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 rounded-xl font-bold text-xs text-[#e6ddff] active:scale-95 transition-all cursor-pointer flex items-center gap-1"
              title="Move Left 1.5mm"
            >
              ◀ Left
            </button>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => handleNudge('up')}
                className="py-2 px-3.5 bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 rounded-xl font-bold text-xs text-[#e6ddff] active:scale-95 transition-all cursor-pointer flex justify-center items-center gap-1"
                title="Move Up 1.5mm"
              >
                ▲ Up
              </button>
              <button
                onClick={() => handleNudge('down')}
                className="py-2 px-3.5 bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 rounded-xl font-bold text-xs text-[#e6ddff] active:scale-95 transition-all cursor-pointer flex justify-center items-center gap-1"
                title="Move Down 1.5mm"
              >
                ▼ Down
              </button>
            </div>
            <button
              onClick={() => handleNudge('right')}
              className="py-2.5 px-3.5 bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 rounded-xl font-bold text-xs text-[#e6ddff] active:scale-95 transition-all cursor-pointer flex items-center gap-1"
              title="Move Right 1.5mm"
            >
              Right ▶
            </button>
          </div>

          <div className="text-[10px] font-semibold text-[#7a7488] text-center font-mono uppercase tracking-wider">
            Current Offset: X: <span className="text-violet-300 font-bold">{gridOffset.x.toFixed(1)}mm</span>, Y: <span className="text-violet-300 font-bold">{gridOffset.y.toFixed(1)}mm</span>
          </div>
        </div>

        {/* Big Print/Download printable PDF block */}
        <div id="pdf-export-card" className="bg-gradient-to-br from-violet-600 to-violet-800 rounded-2xl p-6 text-white shadow-[0_0_40px_-10px_rgba(139,92,246,0.7)] space-y-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-white/10 text-white mt-0.5 shrink-0">
              <Printer className="w-5 h-5 stroke-[2.5px]" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold tracking-tight">Printable PDF document (A4 Scale)</h3>
              <p className="text-violet-100 text-[11px] leading-relaxed mt-1 font-semibold">
                Generates a crisp, vectorized PDF configured at exactly 100% scale. Print instantly at home or any print lab on glossy photo paper.
              </p>
            </div>
          </div>

          <button
            id="download-pdf-btn"
            onClick={downloadPDF}
            disabled={isDownloading !== null}
            className="w-full py-4 bg-white hover:bg-violet-50 text-violet-800 font-extrabold text-xs tracking-wide uppercase rounded-xl transition-all shadow-md active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {isDownloading === 'pdf' ? (
              <>
                <div className="w-4 h-4 border-2 border-violet-800 border-t-transparent rounded-full animate-spin" />
                <span>Generating high-res PDF pack...</span>
              </>
            ) : (
              <>
                <FileText className="w-4 h-4 text-violet-600 stroke-[2.5px]" />
                <span>Download Print-Ready PDF</span>
              </>
            )}
          </button>
        </div>

        {/* Helpful Print Guidelines */}
        <div id="print-guide-card" className="glass-card rounded-2xl p-5 text-xs text-[#c9c3dc] space-y-3">
          <div className="font-bold text-white flex items-center gap-1.5">
            <CheckCircle className="w-4 h-4 text-violet-400 stroke-[2.5px]" />
            <span className="font-extrabold tracking-tight">Calibration Instructions</span>
          </div>
          <ul className="list-disc pl-4 space-y-1.5 text-[#b9b3cc] text-[11px] leading-relaxed font-semibold">
            <li>Select <strong>A4 Paper Size</strong> inside your system print configuration window.</li>
            <li>Verify scale is configured to <strong>100%</strong> (do not select "Fit to Page" or margin scaling).</li>
            <li>Employ high-quality glossy photopaper for government compliance.</li>
            <li>Cut precisely using a utility blade and ruler along the integrated tick marks.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
