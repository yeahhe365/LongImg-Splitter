import React, { useState, useCallback, useRef } from 'react';
import { Upload, FileImage, AlertCircle, ClipboardPaste } from 'lucide-react';

interface DropzoneProps {
  onFileSelect: (file: File) => void;
}

const Dropzone: React.FC<DropzoneProps> = ({ onFileSelect }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const validateAndProcessFile = (file: File) => {
    setError(null);
    if (!file.type.startsWith('image/')) {
      setError('请上传有效的图片文件 (PNG, JPG, WEBP)。');
      return;
    }
    // Optional: Max size check (e.g. 50MB)
    if (file.size > 50 * 1024 * 1024) {
      setError('文件过大，最大限制 50MB。');
      return;
    }
    onFileSelect(file);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndProcessFile(e.dataTransfer.files[0]);
    }
  }, [onFileSelect]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndProcessFile(e.target.files[0]);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={triggerFileInput}
      className={`
        relative w-full h-64 border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all duration-300 group
        ${isDragging 
          ? 'border-indigo-500 bg-indigo-50/50 scale-[1.01]' 
          : 'border-slate-300 hover:border-indigo-400 hover:bg-slate-50'
        }
      `}
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleInputChange}
        accept="image/png, image/jpeg, image/jpg, image/webp"
        className="hidden"
      />

      <div className="flex flex-col items-center space-y-4 p-4 text-center">
        <div className={`p-4 rounded-full transition-colors ${isDragging ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-500 group-hover:bg-indigo-50 group-hover:text-indigo-500'}`}>
          {isDragging ? <Upload size={32} /> : <FileImage size={32} />}
        </div>
        <div>
          <h3 className="text-lg font-semibold text-slate-700">
            {isDragging ? '松开鼠标即可上传' : '点击、拖拽或粘贴(Ctrl+V)图片'}
          </h3>
          <div className="flex items-center justify-center gap-2 text-sm text-slate-500 mt-2">
            <span className="flex items-center gap-1">支持长截图、图表和照片</span>
          </div>
        </div>
      </div>
      
      {/* Visual hint for Ctrl+V */}
      <div className="absolute top-4 right-4 text-slate-300 group-hover:text-indigo-300 transition-colors">
        <ClipboardPaste size={20} />
      </div>

      {error && (
        <div className="absolute bottom-4 flex items-center gap-2 text-red-500 bg-red-50 px-3 py-1 rounded-full text-sm font-medium animate-in fade-in slide-in-from-bottom-2">
          <AlertCircle size={16} />
          {error}
        </div>
      )}
    </div>
  );
};

export default Dropzone;