import React, { useState, useEffect, useCallback, useRef } from 'react';
import { PdfSettings, PaperSize, Orientation } from './types';
import Dropzone from './components/Dropzone';
import SettingsPanel from './components/SettingsPanel';
import Preview from './components/Preview';
import { generatePdf, generatePreviewCuts } from './utils/pdfUtils';
import { FileDown, X, UploadCloud } from 'lucide-react';
import { get, set, del } from 'idb-keyval';

const SETTINGS_KEY = 'longimg-splitter-settings';
const IMAGE_KEY = 'longimg-splitter-current-image';

const DEFAULT_SETTINGS: PdfSettings = {
  paperSize: PaperSize.A4,
  orientation: Orientation.PORTRAIT,
  overlapPx: 0,
  padding: 0,
  quality: 0.95,
};

function App() {
  // --- State Initialization ---

  // 1. Settings (Persisted in localStorage)
  const [settings, setSettings] = useState<PdfSettings>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_KEY);
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    } catch (e) {
      return DEFAULT_SETTINGS;
    }
  });

  // Persist settings on change
  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  // 2. Image Data
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  
  // 3. Cut State
  const [cuts, setCuts] = useState<number[]>([]);
  const [imgSize, setImgSize] = useState<{width: number, height: number} | null>(null);

  // --- Logic ---

  // Shared file processor
  const processFile = useCallback((file: File) => {
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      setImageSrc(e.target?.result as string);
      setImgSize(null);
      setCuts([]); 
    };
    reader.readAsDataURL(file);
  }, []);

  // Handle new file selection (from Dropzone, Global Drop, or Paste)
  const handleFileSelect = useCallback((file: File) => {
    processFile(file);
    // Cache the file to IndexedDB for session restoration
    set(IMAGE_KEY, file).catch(err => console.warn('Failed to cache image', err));
  }, [processFile]);

  // Restore cached image on mount
  useEffect(() => {
    get(IMAGE_KEY).then((file) => {
      if (file && (file instanceof Blob || file instanceof File)) {
        processFile(file as File);
      }
    }).catch(err => console.warn('Failed to restore image', err));
  }, [processFile]);

  // Handle Paste
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (e.clipboardData && e.clipboardData.files.length > 0) {
        const file = e.clipboardData.files[0];
        if (file.type.startsWith('image/')) {
          handleFileSelect(file);
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => {
      window.removeEventListener('paste', handlePaste);
    };
  }, [handleFileSelect]);

  // Global Drag & Drop State
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const dragCounter = useRef(0);

  // Global Drag Handlers
  useEffect(() => {
    const handleDragEnter = (e: DragEvent) => {
      e.preventDefault();
      dragCounter.current += 1;
      if (e.dataTransfer?.types.includes('Files')) {
         setIsDraggingOver(true);
      }
    };

    const handleDragLeave = (e: DragEvent) => {
      e.preventDefault();
      dragCounter.current -= 1;
      if (dragCounter.current <= 0) {
        dragCounter.current = 0;
        setIsDraggingOver(false);
      }
    };

    const handleDragOver = (e: DragEvent) => {
      e.preventDefault(); // Necessary to allow dropping
    };

    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      dragCounter.current = 0;
      setIsDraggingOver(false);
      
      if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
        const file = e.dataTransfer.files[0];
        if (file.type.startsWith('image/')) {
           handleFileSelect(file);
        }
      }
    };

    window.addEventListener('dragenter', handleDragEnter);
    window.addEventListener('dragleave', handleDragLeave);
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('drop', handleDrop);

    return () => {
      window.removeEventListener('dragenter', handleDragEnter);
      window.removeEventListener('dragleave', handleDragLeave);
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('drop', handleDrop);
    };
  }, [handleFileSelect]);


  const handleReset = () => {
    setImageFile(null);
    setImageSrc(null);
    // Note: We deliberately do NOT reset settings here, as per user preference caching.
    setCuts([]);
    setImgSize(null);
    del(IMAGE_KEY); // Remove from cache
  };

  // Recalculate cuts when settings change, but only if we have dimensions
  useEffect(() => {
    if (imgSize) {
      const calculatedCuts = generatePreviewCuts(imgSize.width, imgSize.height, settings);
      setCuts(calculatedCuts);
    }
  }, [settings, imgSize]);

  // Handler called by Preview when image loads
  const handleImageLoad = (width: number, height: number) => {
    setImgSize({ width, height });
  };

  const handleGenerate = async () => {
    if (!imageSrc) return;
    setIsGenerating(true);
    setTimeout(async () => {
      try {
        await generatePdf(imageSrc, settings, cuts);
      } catch (error) {
        console.error("PDF Generation failed", error);
        alert("PDF 生成失败，请检查控制台错误信息。");
      } finally {
        setIsGenerating(false);
      }
    }, 100);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col relative">
      
      {/* Global Drag Overlay */}
      {isDraggingOver && (
        <div className="fixed inset-0 z-50 bg-indigo-600/95 backdrop-blur-sm flex flex-col items-center justify-center text-white animate-in fade-in duration-200 cursor-copy">
          <div className="bg-white/20 p-8 rounded-full mb-6 animate-bounce">
            <UploadCloud size={64} />
          </div>
          <h2 className="text-3xl font-bold tracking-tight">释放鼠标以打开图片</h2>
          <p className="mt-3 text-indigo-100 text-lg">当前内容将被替换</p>
        </div>
      )}

      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-1.5 rounded-lg">
               <FileDown className="text-white" size={20} />
            </div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight">LongImg<span className="text-indigo-600">Splitter</span></h1>
          </div>
          <div className="text-sm text-slate-500 hidden sm:block">
            将长截图转换为可打印的 PDF
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {!imageSrc ? (
          <div className="max-w-2xl mx-auto mt-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-extrabold text-slate-900 mb-4">将长图智能分割为 PDF</h2>
              <p className="text-lg text-slate-600">
                适用于网页截图、聊天记录或长图表。
                <br className="hidden sm:block" />
                支持 <strong>Ctrl + V</strong> 或直接拖入图片。
              </p>
            </div>
            <Dropzone onFileSelect={handleFileSelect} />
            
            <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-6 text-center text-slate-600">
                <div className="p-4 bg-white rounded-lg shadow-sm border border-slate-100">
                    <div className="font-semibold text-slate-800 mb-1">本地处理</div>
                    <div className="text-sm">您的文件绝不会上传到服务器，隐私安全有保障。</div>
                </div>
                <div className="p-4 bg-white rounded-lg shadow-sm border border-slate-100">
                    <div className="font-semibold text-slate-800 mb-1">自动缓存</div>
                    <div className="text-sm">自动保存当前进度和配置，刷新页面不丢失。</div>
                </div>
                <div className="p-4 bg-white rounded-lg shadow-sm border border-slate-100">
                    <div className="font-semibold text-slate-800 mb-1">全局拖拽</div>
                    <div className="text-sm">随时将新图片拖入页面即可快速切换。</div>
                </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:h-[calc(100vh-8rem)] h-auto animate-in fade-in duration-500">
            {/* Sidebar / Settings */}
            <div className="lg:col-span-3 order-2 lg:order-1 h-full">
               <SettingsPanel 
                  settings={settings} 
                  onChange={setSettings} 
                  onGenerate={handleGenerate}
                  isGenerating={isGenerating}
               />
               <button 
                onClick={handleReset}
                className="mt-4 w-full text-sm text-slate-500 hover:text-red-500 transition-colors flex items-center justify-center gap-1"
               >
                 <X size={14} /> 关闭并上传新图片
               </button>
            </div>

            {/* Preview Area */}
            <div className="lg:col-span-9 order-1 lg:order-2 h-[600px] lg:h-full">
              <Preview 
                imageSrc={imageSrc} 
                settings={settings}
                cuts={cuts}
                setCuts={setCuts}
                onImageLoad={handleImageLoad}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;