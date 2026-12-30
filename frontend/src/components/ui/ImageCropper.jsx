import { useState, useCallback, useEffect } from 'react';
import Cropper from 'react-easy-crop';
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  RotateCw,
  RefreshCw,
  Eye,
  Check,
  Maximize2,
} from 'lucide-react';
import { getCroppedImg } from '../../utils/cropImage';

const LOGO_ASPECT_PRESETS = [
  { id: 'landscape', label: 'Landscape (16:9)', aspect: 16 / 9 },
  { id: 'wide', label: 'Wide (2:1)', aspect: 2 / 1 },
  { id: 'standard', label: 'Standard (4:3)', aspect: 4 / 3 },
  { id: 'square', label: 'Square (1:1)', aspect: 1 },
  { id: 'portrait', label: 'Portrait (3:4)', aspect: 3 / 4 },
  { id: 'custom', label: 'Freeform Ratio', aspect: null },
];

export default function ImageCropper({
  isOpen,
  imageSrc,
  fileName = 'image.png',
  mimeType = 'image/png',
  mode = 'avatar', // 'avatar' | 'logo' | 'favicon'
  title,
  onClose,
  onSave,
}) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);

  const [logoPreset, setLogoPreset] = useState('square');
  const [customRatio, setCustomRatio] = useState(1.5);
  const [previewData, setPreviewData] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setRotation(0);
      setLogoPreset(mode === 'logo' ? 'standard' : 'square');
      setPreviewData(null);
    }
  }, [isOpen, imageSrc, mode]);

  useEffect(() => {
    return () => {
      if (previewData?.previewUrl) {
        URL.revokeObjectURL(previewData.previewUrl);
      }
    };
  }, [previewData]);

  const onCropComplete = useCallback((_, areaPixels) => {
    setCroppedAreaPixels(areaPixels);
  }, []);

  if (!isOpen || !imageSrc) return null;

  const getActiveAspect = () => {
    if (mode === 'avatar' || mode === 'favicon') return 1;
    if (logoPreset === 'custom') return customRatio;
    return LOGO_ASPECT_PRESETS.find((p) => p.id === logoPreset)?.aspect || 4 / 3;
  };

  const handleReset = () => {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
    setPreviewData(null);
  };

  const handleCenter = () => {
    setCrop({ x: 0, y: 0 });
  };

  const handlePreview = async () => {
    if (!croppedAreaPixels) return;
    try {
      const maxDim = mode === 'favicon' ? 256 : 1024;
      const result = await getCroppedImg(
        imageSrc,
        croppedAreaPixels,
        rotation,
        fileName,
        mimeType,
        maxDim
      );
      setPreviewData(result);
    } catch {
      // ignore preview error
    }
  };

  const handleSave = async () => {
    if (!croppedAreaPixels) return;
    setSaving(true);
    try {
      const maxDim = mode === 'favicon' ? 256 : 1024;
      const result = await getCroppedImg(
        imageSrc,
        croppedAreaPixels,
        rotation,
        fileName,
        mimeType,
        maxDim
      );
      await onSave(result.file);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const modalTitle =
    title ||
    (mode === 'logo'
      ? 'Crop & Adjust University Logo'
      : mode === 'favicon'
      ? 'Crop Browser Favicon (1:1)'
      : 'Crop Profile Photograph');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-sm">
      <div className="w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="text-base font-semibold text-slate-900">{modalTitle}</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Drag to reposition, scroll or slide to zoom, and rotate as needed before saving.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/70"
            aria-label="Close cropper"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          {/* Logo Aspect Ratio Presets */}
          {mode === 'logo' && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-slate-600 mr-1">Crop Proportions:</span>
                {LOGO_ASPECT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setLogoPreset(preset.id);
                      setPreviewData(null);
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition ${
                      logoPreset === preset.id
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              {logoPreset === 'custom' && (
                <div className="flex items-center gap-3 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
                  <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
                    Aspect Ratio ({customRatio.toFixed(2)}:1)
                  </span>
                  <input
                    type="range"
                    min={0.5}
                    max={3.0}
                    step={0.05}
                    value={customRatio}
                    onChange={(e) => setCustomRatio(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
              )}
            </div>
          )}

          {/* Cropper Canvas or Result Preview */}
          {previewData ? (
            <div className="h-72 sm:h-80 bg-slate-100 rounded-xl border border-slate-200 flex flex-col items-center justify-center p-6 gap-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Cropped Result Preview ({previewData.width} &times; {previewData.height}px)
              </p>
              {mode === 'avatar' ? (
                <div className="flex items-center gap-6">
                  <img
                    src={previewData.previewUrl}
                    alt="Circular Avatar Preview"
                    className="w-36 h-36 rounded-full object-cover border-4 border-white shadow-lg"
                  />
                  <img
                    src={previewData.previewUrl}
                    alt="Square Preview"
                    className="w-28 h-28 rounded-xl object-cover border border-slate-200 shadow"
                  />
                </div>
              ) : mode === 'favicon' ? (
                <div className="flex items-center gap-6">
                  <div className="flex flex-col items-center gap-1.5">
                    <img src={previewData.previewUrl} alt="64px Favicon" className="w-16 h-16 rounded-lg border border-slate-200 bg-white p-1 shadow" />
                    <span className="text-[11px] text-slate-500">64 &times; 64</span>
                  </div>
                  <div className="flex flex-col items-center gap-1.5">
                    <img src={previewData.previewUrl} alt="32px Favicon" className="w-8 h-8 rounded border border-slate-200 bg-white p-0.5 shadow" />
                    <span className="text-[11px] text-slate-500">32 &times; 32</span>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
                  <img
                    src={previewData.previewUrl}
                    alt="Logo Preview"
                    className="max-h-44 w-auto object-contain"
                  />
                </div>
              )}
              <button
                type="button"
                onClick={() => setPreviewData(null)}
                className="text-xs font-medium text-indigo-600 hover:underline"
              >
                &larr; Back to Crop Editor
              </button>
            </div>
          ) : (
            <div className="relative h-72 sm:h-80 bg-slate-900 rounded-xl overflow-hidden border border-slate-300">
              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                rotation={rotation}
                aspect={getActiveAspect()}
                cropShape={mode === 'avatar' ? 'round' : 'rect'}
                showGrid={true}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onRotationChange={setRotation}
                onCropComplete={onCropComplete}
              />
            </div>
          )}

          {/* Controls Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            {/* Zoom Controls */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.1).toFixed(2))))}
                className="p-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
                title="Zoom Out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="flex-1 accent-indigo-600"
                aria-label="Zoom"
              />
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(3, Number((z + 0.1).toFixed(2))))}
                className="p-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
                title="Zoom In"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono text-slate-600 w-10 text-right">{zoom.toFixed(1)}x</span>
            </div>

            {/* Rotation & Position Controls */}
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRotation((r) => (r - 90) % 360)}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1"
                title="Rotate 90° Left"
              >
                <RotateCcw className="w-3.5 h-3.5" /> -90°
              </button>
              <button
                type="button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1"
                title="Rotate 90° Right"
              >
                <RotateCw className="w-3.5 h-3.5" /> +90°
              </button>
              <button
                type="button"
                onClick={handleCenter}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1"
                title="Center Image"
              >
                <Maximize2 className="w-3.5 h-3.5" /> Center
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1"
                title="Reset Crop"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Reset
              </button>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handlePreview}
            className="px-3.5 py-2 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg inline-flex items-center gap-1.5"
          >
            <Eye className="w-4 h-4" /> Preview Result
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Check className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Cropped Image'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
