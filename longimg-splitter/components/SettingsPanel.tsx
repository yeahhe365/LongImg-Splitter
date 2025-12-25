import React from 'react';
import { PdfSettings, PaperSize, Orientation } from '../types';
import { Settings, FileText, Minimize, Maximize, Scissors } from 'lucide-react';

interface SettingsPanelProps {
  settings: PdfSettings;
  onChange: (newSettings: PdfSettings) => void;
  onGenerate: () => void;
  isGenerating: boolean;
}

const SettingsPanel: React.FC<SettingsPanelProps> = ({ settings, onChange, onGenerate, isGenerating }) => {
  
  const handleChange = <K extends keyof PdfSettings>(key: K, value: PdfSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-6 sticky top-6">
      <div className="flex items-center gap-2 pb-4 border-b border-slate-100">
        <Settings className="text-indigo-600" size={20} />
        <h2 className="text-lg font-semibold text-slate-800">导出配置</h2>
      </div>

      {/* Paper Size */}
      <div className="space-y-3">
        <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
          <FileText size={16} /> 纸张规格
        </label>
        <div className="grid grid-cols-3 gap-2">
          {Object.values(PaperSize).map((size) => (
            <button
              key={size}
              onClick={() => handleChange('paperSize', size)}
              className={`
                px-3 py-2 text-sm rounded-lg border transition-colors
                ${settings.paperSize === size
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
                }
              `}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      {/* Orientation */}
      <div className="space-y-3">
        <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
          <Maximize size={16} className="rotate-90" /> 纸张方向
        </label>
        <div className="flex bg-slate-100 p-1 rounded-lg">
          <button
            onClick={() => handleChange('orientation', Orientation.PORTRAIT)}
            className={`flex-1 py-1.5 text-sm rounded-md font-medium transition-all ${
              settings.orientation === Orientation.PORTRAIT
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            纵向 (Portrait)
          </button>
          <button
            onClick={() => handleChange('orientation', Orientation.LANDSCAPE)}
            className={`flex-1 py-1.5 text-sm rounded-md font-medium transition-all ${
              settings.orientation === Orientation.LANDSCAPE
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            横向 (Landscape)
          </button>
        </div>
      </div>

      {/* Sliders */}
      <div className="space-y-5">
        
        {/* Padding */}
        <div>
            <div className="flex justify-between mb-1">
                <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                    <Minimize size={16} /> 页面边距 (mm)
                </label>
                <span className="text-xs font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-600">{settings.padding}mm</span>
            </div>
            <input
                type="range"
                min="0"
                max="50"
                step="5"
                value={settings.padding}
                onChange={(e) => handleChange('padding', parseInt(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
        </div>

        {/* Overlap */}
        <div>
            <div className="flex justify-between mb-1">
                <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                    <Scissors size={16} /> 切割重叠 (px)
                </label>
                <span className="text-xs font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-600">{settings.overlapPx}px</span>
            </div>
            <input
                type="range"
                min="0"
                max="200"
                step="10"
                value={settings.overlapPx}
                onChange={(e) => handleChange('overlapPx', parseInt(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
            <p className="text-xs text-slate-400 mt-1">设置重叠区域可防止文字在分页处被切断。</p>
        </div>
      </div>

      <div className="pt-4 border-t border-slate-100">
        <button
          onClick={onGenerate}
          disabled={isGenerating}
          className={`
            w-full py-3 px-4 rounded-xl flex items-center justify-center gap-2 font-semibold text-white shadow-lg shadow-indigo-200
            transition-all transform active:scale-95
            ${isGenerating 
                ? 'bg-slate-400 cursor-not-allowed' 
                : 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-indigo-300'
            }
          `}
        >
          {isGenerating ? (
            <>
              <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              正在处理...
            </>
          ) : (
            <>下载 PDF</>
          )}
        </button>
      </div>
    </div>
  );
};

export default SettingsPanel;