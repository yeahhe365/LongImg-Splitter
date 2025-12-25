import React, { useState, useRef, useEffect, useCallback } from 'react';
import { PdfSettings } from '../types';
import { Eye, GripHorizontal, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';

interface PreviewProps {
  imageSrc: string;
  settings: PdfSettings;
  cuts: number[];
  setCuts: (cuts: number[]) => void;
  onImageLoad: (width: number, height: number) => void;
}

const Preview: React.FC<PreviewProps> = ({ imageSrc, settings, cuts, setCuts, onImageLoad }) => {
  const imgRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [imgDimensions, setImgDimensions] = useState({ width: 0, height: 0 });
  
  // Zoom state: 1.0 = 100% (Fit Width of container)
  const [zoom, setZoom] = useState(1.0);

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const target = e.target as HTMLImageElement;
    const dims = { width: target.naturalWidth, height: target.naturalHeight };
    setImgDimensions(dims);
    onImageLoad(dims.width, dims.height);
  };

  const handleZoomIn = () => setZoom(z => Math.min(z + 0.25, 3.0));
  const handleZoomOut = () => setZoom(z => Math.max(z - 0.25, 0.25));
  const handleResetZoom = () => setZoom(1.0);

  const handleMouseDown = (index: number, e: React.MouseEvent) => {
    e.preventDefault();
    setDraggingIndex(index);
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (draggingIndex === null || !imgRef.current) return;

    const imgRect = imgRef.current.getBoundingClientRect();
    
    // Calculate Y relative to the image top
    let relativeY = e.clientY - imgRect.top;
    
    // Convert screen pixels to image pixels (scale factor)
    // Note: This automatically accounts for the current zoom level because 
    // imgRect.height is the rendered height on screen.
    const scale = imgDimensions.height / imgRect.height;
    let imagePixelY = relativeY * scale;

    // Constraints
    // 1. Cannot go below 0
    // 2. Cannot go above image height
    imagePixelY = Math.max(0, Math.min(imgDimensions.height, imagePixelY));

    // Optional: Constrain between previous and next cut to prevent crossing lines
    const prevCut = draggingIndex > 0 ? cuts[draggingIndex - 1] : 0;
    const nextCut = draggingIndex < cuts.length - 1 ? cuts[draggingIndex + 1] : imgDimensions.height;
    
    // Add a small buffer so they don't overlap completely
    const buffer = 10; 
    if (imagePixelY < prevCut + buffer) imagePixelY = prevCut + buffer;
    if (imagePixelY > nextCut - buffer) imagePixelY = nextCut - buffer;

    // Update cuts state
    const newCuts = [...cuts];
    newCuts[draggingIndex] = Math.round(imagePixelY);
    setCuts(newCuts);

  }, [draggingIndex, cuts, imgDimensions]);

  const handleMouseUp = useCallback(() => {
    setDraggingIndex(null);
  }, []);

  useEffect(() => {
    if (draggingIndex !== null) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    } else {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [draggingIndex, handleMouseMove, handleMouseUp]);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 h-full flex flex-col">
      <div className="flex items-center gap-2 mb-4">
        <div className="flex items-center gap-2 text-slate-700 font-medium flex-1">
          <Eye size={18} className="text-indigo-600" />
          <span>预览 & 编辑</span>
          <span className="hidden sm:inline text-xs font-normal text-slate-400 ml-2">
            {imgDimensions.width > 0 ? `${imgDimensions.width} x ${imgDimensions.height}px` : '-'}
          </span>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center bg-slate-100 rounded-lg p-1 gap-1">
          <button 
            onClick={handleZoomOut}
            className="p-1.5 hover:bg-white rounded-md text-slate-600 transition-colors disabled:opacity-50"
            disabled={zoom <= 0.25}
            title="缩小"
          >
            <ZoomOut size={16} />
          </button>
          <span className="text-xs font-mono min-w-[3ch] text-center select-none text-slate-600">
            {Math.round(zoom * 100)}%
          </span>
          <button 
            onClick={handleZoomIn}
            className="p-1.5 hover:bg-white rounded-md text-slate-600 transition-colors disabled:opacity-50"
            disabled={zoom >= 3.0}
            title="放大"
          >
            <ZoomIn size={16} />
          </button>
          <div className="w-px h-4 bg-slate-300 mx-1"></div>
          <button 
            onClick={handleResetZoom}
            className="p-1.5 hover:bg-white rounded-md text-slate-600 transition-colors"
            title="重置缩放"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      <div 
        ref={containerRef}
        className="relative flex-1 bg-slate-100 rounded-lg overflow-auto p-4 select-none scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-slate-100"
      >
        {/* 
          Wrapper for zooming. 
          mx-auto centers it if zoom < 100% or if parent is wider.
          transition ensures smooth zoom effect.
        */}
        <div 
            className="relative mx-auto origin-top transition-[width] duration-200 ease-out shadow-md bg-white"
            style={{ 
                width: `${zoom * 100}%`,
                // Ensure min-width doesn't break small zooms, but generally we want it to respond to the slider
            }}
        >
          <img
            ref={imgRef}
            src={imageSrc}
            alt="Preview"
            onLoad={handleImageLoad}
            className="w-full h-auto block pointer-events-none" 
            style={{ maxHeight: 'none' }} 
          />
          
          {/* Overlap Zones Visualization */}
          {imgDimensions.height > 0 && settings.overlapPx > 0 && cuts.map((cutY, index) => (
             <div
                key={`overlap-${index}`}
                className="absolute w-full left-0 pointer-events-none z-10"
                style={{
                    top: `${((cutY - settings.overlapPx) / imgDimensions.height) * 100}%`,
                    height: `${(settings.overlapPx / imgDimensions.height) * 100}%`,
                    background: 'repeating-linear-gradient(45deg, rgba(250, 204, 21, 0.1), rgba(250, 204, 21, 0.1) 10px, rgba(250, 204, 21, 0.2) 10px, rgba(250, 204, 21, 0.2) 20px)',
                    borderTop: '1px dashed rgba(234, 179, 8, 0.6)',
                }}
             />
          ))}

          {/* Overlay Lines */}
          {imgDimensions.height > 0 && cuts.map((cutY, index) => (
            <div
                key={index}
                className={`absolute w-full group z-20 flex flex-col items-center cursor-row-resize hover:z-30`}
                style={{
                    top: `${(cutY / imgDimensions.height) * 100}%`,
                    left: 0,
                    // Center the hit area on the line
                    transform: 'translateY(-50%)',
                    height: '24px', // Invisible hit area height for easier grabbing
                }}
                onMouseDown={(e) => handleMouseDown(index, e)}
            >
                {/* Visual Line */}
                <div className={`w-full border-t-2 border-dashed transition-colors duration-200 mt-[11px]
                    ${draggingIndex === index ? 'border-indigo-600 shadow-[0_0_8px_rgba(79,70,229,0.5)]' : 'border-red-500 group-hover:border-indigo-500'}
                `}></div>
                
                {/* Handle / Page Number Badge */}
                <div className="absolute right-0 top-1/2 -translate-y-1/2 pr-2 opacity-70 group-hover:opacity-100 transition-opacity">
                    <div className={`
                        text-[10px] px-2 py-0.5 rounded-full shadow-sm flex items-center gap-1 whitespace-nowrap
                        ${draggingIndex === index 
                            ? 'bg-indigo-600 text-white' 
                            : 'bg-red-500 text-white group-hover:bg-indigo-500'}
                    `}>
                        <GripHorizontal size={10} />
                        第 {index + 1} 页尾
                    </div>
                </div>
            </div>
          ))}
          
          {/* Start Indicator */}
          <div className="absolute top-0 left-0 w-full border-t-4 border-indigo-500/50 pointer-events-none"></div>
        </div>
      </div>
      
      <div className="mt-3 text-center text-xs text-slate-400">
        黄色区域为重叠部分 | 拖动红色虚线可调整切割位置 | 总页数: {cuts.length + 1}
      </div>
    </div>
  );
};

export default Preview;