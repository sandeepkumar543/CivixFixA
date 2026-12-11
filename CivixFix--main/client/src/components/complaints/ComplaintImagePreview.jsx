import React, { useState, useEffect } from 'react';
import { UploadCloud, X, Image as ImageIcon, AlertCircle } from 'lucide-react';

export default function ComplaintImagePreview({ onFileSelect, selectedFile, error }) {
  const [previewUrl, setPreviewUrl] = useState(null);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }
    if (typeof selectedFile === 'string') {
      setPreviewUrl(selectedFile);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      onFileSelect(file);
    }
  };

  const handleRemove = () => {
    onFileSelect(null);
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '';
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-slate-300">
        Complaint Photo Evidence <span className="text-slate-500 font-normal">(Optional, max 5MB - JPG, PNG, WEBP)</span>
      </label>

      {previewUrl ? (
        <div className="relative rounded-2xl overflow-hidden border border-slate-700 bg-slate-950 p-2 flex items-center gap-3">
          <img
            src={previewUrl}
            alt="Complaint Preview"
            className="w-20 h-20 object-cover rounded-xl border border-slate-800 flex-shrink-0"
          />
          <div className="overflow-hidden flex-1 text-xs">
            <div className="font-semibold text-white truncate">
              {selectedFile?.name || 'Uploaded Photo'}
            </div>
            {selectedFile?.size && (
              <div className="text-[11px] text-slate-400 mt-0.5">
                Size: {formatFileSize(selectedFile.size)}
              </div>
            )}
            <div className="text-[10px] text-emerald-400 font-medium mt-1">
              Ready for upload
            </div>
          </div>
          <button
            type="button"
            onClick={handleRemove}
            className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-rose-400 transition-colors border border-slate-700"
            title="Remove Photo"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="relative border-2 border-dashed border-slate-800 hover:border-indigo-500/50 rounded-2xl p-6 text-center bg-slate-950/40 hover:bg-slate-950/80 transition-all cursor-pointer group">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
          />
          <div className="flex flex-col items-center justify-center gap-2">
            <div className="p-3 bg-indigo-500/10 rounded-2xl border border-indigo-500/20 text-indigo-400 group-hover:scale-110 transition-transform">
              <UploadCloud className="w-6 h-6" />
            </div>
            <div className="text-xs font-semibold text-slate-300">
              Click or drag photo here to attach evidence
            </div>
            <p className="text-[11px] text-slate-500">Supports JPG, PNG, WEBP up to 5MB</p>
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-1.5 text-xs text-rose-400 mt-1">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
