import React, { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader, type IScannerControls } from '@zxing/browser';
import {
  Apple,
  Camera,
  FileImage,
  Loader2,
  Recycle,
  ScanBarcode,
  Search,
  Sparkles,
  StopCircle,
} from 'lucide-react';
import type { ChildProfile, ItemCategory, ScanMethod, ScanResult } from '../types/tendly';
import { SAMPLE_SCAN_PRESETS, type SampleScanPreset } from '../lib/demoData';
import { prepareImageForOcr } from '../lib/imageUtils';
import { calculateAgeMonths, evaluateProductSafety } from '../lib/safetyEngine';
import { analyzeProductInput } from '../lib/tendlyApi';

interface ScanViewProps {
  activeChild: ChildProfile;
  isLiveMode: boolean;
  onScanComplete: (result: ScanResult) => void;
}

const RECYCLING_CODES = [
  { code: '#1', label: '#1 PET' },
  { code: '#2', label: '#2 HDPE' },
  { code: '#3', label: '#3 PVC' },
  { code: '#4', label: '#4 LDPE' },
  { code: '#5', label: '#5 PP' },
  { code: '#6', label: '#6 PS' },
  { code: '#7', label: '#7 PC/Other' },
];

export const ScanView: React.FC<ScanViewProps> = ({ activeChild, isLiveMode, onScanComplete }) => {
  const [mode, setMode] = useState<ScanMethod>('barcode');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [itemNameHint, setItemNameHint] = useState('');
  const [categoryHint, setCategoryHint] = useState<ItemCategory>('food');
  const [manualText, setManualText] = useState('');
  const [selectedRecyclingCode, setSelectedRecyclingCode] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imagePayload, setImagePayload] = useState<{ base64: string; mimeType: string } | null>(null);

  const [loading, setLoading] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const ageMonths = calculateAgeMonths(activeChild.birth_date);
  const activeRuleCount = activeChild.allergies.length + activeChild.sensitivities.length;

  const stopCamera = () => {
    try {
      controlsRef.current?.stop();
    } catch {
      // Ignore cleanup errors
    }
    controlsRef.current = null;
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  useEffect(() => {
    if (mode !== 'barcode') {
      stopCamera();
    }
    if (mode === 'material_tag') {
      setCategoryHint('material');
    } else if (mode === 'ocr_label' && categoryHint === 'material') {
      setCategoryHint('food');
    }
    setScanError(null);
  }, [mode]);

  const handleBarcodeLookup = async (rawCode: string) => {
    const clean = rawCode.replace(/\D/g, '');
    if (!clean) {
      setScanError('Please enter or scan a numeric UPC/EAN barcode.');
      return;
    }
    setScanError(null);
    setLoading(true);
    try {
      const result = await analyzeProductInput(
        {
          mode: 'barcode',
          child: activeChild,
          barcode: clean,
          persist: true,
        },
        isLiveMode
      );
      onScanComplete(result);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Barcode lookup failed.');
    } finally {
      setLoading(false);
    }
  };

  const startCameraScanner = async () => {
    setCameraError(null);
    setScanError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is unavailable in this browser. Enter a barcode or try a preset below.');
      return;
    }

    setCameraActive(true);
    try {
      const reader = new BrowserMultiFormatReader();
      if (!videoRef.current) return;
      const controls = await reader.decodeFromVideoDevice(undefined, videoRef.current, (result) => {
        if (result) {
          const codeText = result.getText();
          setBarcodeInput(codeText);
          stopCamera();
          void handleBarcodeLookup(codeText);
        }
      });
      controlsRef.current = controls;
    } catch {
      setCameraActive(false);
      setCameraError('Camera permission denied or no webcam found. Use manual barcode entry or presets.');
    }
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setScanError(null);
    try {
      const prepared = await prepareImageForOcr(file);
      setImagePreview(prepared.previewUrl);
      setImagePayload({ base64: prepared.base64, mimeType: prepared.mimeType });
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Could not load image.');
    }
  };

  const handleOcrSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setScanError(null);
    setLoading(true);
    try {
      const result = await analyzeProductInput(
        {
          mode,
          child: activeChild,
          imageBase64: imagePayload?.base64,
          mimeType: imagePayload?.mimeType,
          manualText,
          itemNameHint,
          categoryHint,
          recyclingCodeHint: selectedRecyclingCode ?? undefined,
          persist: true,
        },
        isLiveMode
      );
      onScanComplete(result);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Could not analyze label.');
    } finally {
      setLoading(false);
    }
  };

  const runPresetScan = (preset: SampleScanPreset) => {
    setScanError(null);
    const evaluation = evaluateProductSafety(
      {
        item_name: preset.item_name,
        brand: preset.brand,
        category: preset.category,
        ingredients: preset.raw_ingredients,
        materials: preset.materials,
        recycling_code: preset.recycling_code,
        nutrition_per_100g: preset.nutrition_per_100g,
        warnings: preset.warnings,
      },
      activeChild
    );

    onScanComplete({
      id: crypto.randomUUID(),
      child_id: activeChild.id,
      parent_id: activeChild.parent_id,
      item_name: preset.item_name,
      brand: preset.brand,
      category: preset.category,
      scan_method: preset.scan_method,
      verdict: evaluation.verdict,
      triggered_flags: evaluation.triggered_flags,
      raw_ingredients: preset.raw_ingredients,
      materials: preset.materials,
      recycling_code: preset.recycling_code ?? null,
      nutrition_per_100g: preset.nutrition_per_100g ?? null,
      warnings: preset.warnings ?? [],
      prep_tips: evaluation.prep_tips,
      ai_summary: preset.ai_summary,
      barcode: preset.barcode ?? null,
      source: 'Tendly Sample Catalog',
      created_at: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-4 px-4 pt-2 pb-6">
      <div className="px-1">
        <h1 className="font-heading text-2xl font-extrabold text-tendly-ink">Quick Scan</h1>
        <p className="text-xs text-tendly-muted">
          Deterministic checks tuned to <span className="font-semibold text-tendly-forest">{activeChild.name}</span> ({ageMonths}m).
        </p>
      </div>

      {/* 3-Column Mode Pill Tabs (fits cleanly on 360px+ screens) */}
      <div className="grid grid-cols-3 gap-1.5">
        {[
          { id: 'barcode' as const, label: 'Barcode', Icon: ScanBarcode },
          { id: 'ocr_label' as const, label: 'Label OCR', Icon: Camera },
          { id: 'material_tag' as const, label: 'Materials', Icon: Recycle },
        ].map(({ id, label, Icon }) => {
          const active = mode === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-1.5 py-1 text-[11px] sm:text-xs font-bold transition active:scale-[0.96] ${
                active
                  ? 'border border-tendly-line bg-white text-tendly-ink shadow-editorial'
                  : 'bg-[#E9EFEA] text-tendly-subink hover:bg-tendly-sage'
              }`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                  active ? 'bg-tendly-forest text-white' : 'bg-white/75 text-tendly-forest'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {/* 3-Column Rounded Square Category Selector (center phone grid) */}
      <div>
        <span className="px-1 text-xs font-bold text-tendly-ink">Item Category</span>
        <div className="mt-2 grid grid-cols-3 gap-2.5">
          {(
            [
              { id: 'food', label: 'Food', Icon: Apple },
              { id: 'product', label: 'Care', Icon: Sparkles },
              { id: 'material', label: 'Materials', Icon: Recycle },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = categoryHint === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setCategoryHint(id);
                  if (id === 'material' && mode === 'ocr_label') setMode('material_tag');
                }}
                className={`flex min-h-[74px] flex-col items-center justify-center gap-1.5 rounded-[20px] px-2 py-3 text-xs font-bold transition active:scale-[0.97] ${
                  active
                    ? 'border-2 border-tendly-forest bg-white text-tendly-forest shadow-sm'
                    : 'border border-transparent bg-[#EDF2EE] text-tendly-subink hover:bg-tendly-sage/80'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'text-tendly-forest' : 'text-tendly-muted'}`} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {scanError && (
        <div className="rounded-[20px] border border-tendly-amber/30 bg-tendly-amber-soft px-4 py-3 text-xs font-medium text-amber-900">
          {scanError}
        </div>
      )}

      {mode === 'barcode' ? (
        <section className="space-y-3.5 rounded-[28px] border border-tendly-line bg-white p-4 sm:p-5 shadow-editorial">
          {/* Card Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-tendly-forest text-white">
                <ScanBarcode className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-heading text-sm font-extrabold text-tendly-ink">Barcode Lookup</h2>
                <p className="text-[11px] text-tendly-muted">Open Food &amp; Beauty Facts</p>
              </div>
            </div>
          </div>

          {/* Embedded 2-Column Context Summary */}
          <div className="grid grid-cols-2 divide-x divide-tendly-line rounded-[20px] border border-tendly-line/70 bg-tendly-canvas py-2.5 text-center">
            <div>
              <div className="text-[11px] text-tendly-muted">Child Age</div>
              <div className="font-heading text-sm font-extrabold text-tendly-ink">{ageMonths} months</div>
            </div>
            <div>
              <div className="text-[11px] text-tendly-muted">Active Guards</div>
              <div className="font-heading text-sm font-extrabold text-tendly-forest">{activeRuleCount} rules</div>
            </div>
          </div>

          {/* Camera Viewfinder */}
          <div className="relative overflow-hidden rounded-[22px] bg-tendly-ink text-white">
            <video
              ref={videoRef}
              className={`h-44 w-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
              muted
              playsInline
            />
            {!cameraActive && (
              <div className="flex h-44 flex-col items-center justify-center bg-gradient-to-br from-tendly-forest to-[#1B5239] p-5 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 text-white">
                  <Camera className="h-5 w-5" />
                </div>
                <p className="mt-2 text-sm font-bold">Live Barcode Scanner</p>
                <p className="mt-1 text-[11px] text-emerald-100/90">
                  Point your camera at any food or personal care barcode.
                </p>
              </div>
            )}
            {cameraActive && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-24 w-56 rounded-2xl border-2 border-tendly-green shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
              </div>
            )}
          </div>

          {cameraError && <p className="text-xs text-tendly-amber">{cameraError}</p>}

          {cameraActive ? (
            <button
              type="button"
              onClick={stopCamera}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-tendly-crimson-soft px-4 text-xs font-bold text-tendly-crimson active:scale-[0.98]"
            >
              <StopCircle className="h-4 w-4" />
              Stop Camera
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void startCameraScanner()}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-tendly-sage px-4 text-xs font-bold text-tendly-forest transition active:scale-[0.98] hover:bg-tendly-forest hover:text-white"
            >
              <Camera className="h-4 w-4" />
              Start Camera Scan
            </button>
          )}

          {/* Manual Barcode Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleBarcodeLookup(barcodeInput);
            }}
            className="flex gap-2"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-tendly-muted" />
              <input
                type="text"
                inputMode="numeric"
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                placeholder="Enter UPC / EAN (e.g. 3017620422003)"
                aria-label="Enter product barcode"
                className="min-h-[44px] w-full rounded-full border border-tendly-line bg-tendly-canvas pl-10 pr-4 text-xs text-tendly-ink placeholder:text-tendly-muted focus:border-tendly-green focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="flex min-h-[44px] items-center justify-center rounded-full bg-tendly-forest px-5 text-xs font-bold text-white transition active:scale-[0.97] hover:bg-tendly-forest/90 disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Verify'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setBarcodeInput('3017620422003');
              void handleBarcodeLookup('3017620422003');
            }}
            className="min-h-[44px] w-full rounded-full border border-tendly-line bg-tendly-canvas px-3 text-xs font-medium text-tendly-subink transition hover:bg-tendly-sage hover:text-tendly-forest"
          >
            Try Live API Barcode: <span className="font-bold">3017620422003</span>
          </button>
        </section>
      ) : (
        /* Mode B: OCR Label & Material Tag Scanner */
        <form
          onSubmit={handleOcrSubmit}
          className="space-y-3.5 rounded-[28px] border border-tendly-line bg-white p-4 sm:p-5 shadow-editorial"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-tendly-forest text-white">
              {mode === 'material_tag' ? <Recycle className="h-5 w-5" /> : <Camera className="h-5 w-5" />}
            </span>
            <div>
              <h2 className="font-heading text-sm font-extrabold text-tendly-ink">
                {mode === 'material_tag' ? 'Material & Plastic Check' : 'Label OCR Scanner'}
              </h2>
              <p className="text-[11px] text-tendly-muted">
                Capture a label photo or paste text / resin code.
              </p>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[104px] w-full flex-col items-center justify-center gap-2 rounded-[22px] border-2 border-dashed border-tendly-green/45 bg-tendly-sage/50 p-4 text-center transition active:scale-[0.99] hover:bg-tendly-sage"
          >
            {imagePreview ? (
              <img
                src={imagePreview}
                alt="Captured label preview"
                className="max-h-36 rounded-2xl object-contain"
              />
            ) : (
              <>
                <FileImage className="h-6 w-6 text-tendly-forest" />
                <span className="text-xs font-semibold text-tendly-forest">
                  Tap to Snap or Upload Label / Plastic Stamp
                </span>
              </>
            )}
          </button>

          {/* Recycling Code Tap Grid */}
          <div>
            <label className="block text-xs font-semibold text-tendly-subink">
              Plastic Recycling Code (optional)
            </label>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {RECYCLING_CODES.map((rc) => {
                const selected = selectedRecyclingCode === rc.code;
                return (
                  <button
                    key={rc.code}
                    type="button"
                    onClick={() => setSelectedRecyclingCode(selected ? null : rc.code)}
                    className={`min-h-[42px] rounded-full px-3 text-xs font-semibold transition active:scale-[0.96] ${
                      selected
                        ? 'bg-tendly-forest text-white shadow-sm'
                        : 'border border-tendly-line bg-tendly-canvas text-tendly-ink hover:bg-tendly-sage'
                    }`}
                  >
                    {rc.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="ocr-item-name" className="block text-xs font-semibold text-tendly-subink">
              Item Name
            </label>
            <input
              id="ocr-item-name"
              type="text"
              value={itemNameHint}
              onChange={(e) => setItemNameHint(e.target.value)}
              placeholder={mode === 'material_tag' ? 'e.g. Silicone Sippy Cup' : 'e.g. Honey Oat Puffs'}
              className="mt-1 min-h-[44px] w-full rounded-2xl border border-tendly-line bg-tendly-canvas px-3.5 text-xs text-tendly-ink focus:border-tendly-green focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="ocr-ingredients-text" className="block text-xs font-semibold text-tendly-subink">
              {mode === 'material_tag'
                ? 'Materials / Warnings (comma-separated)'
                : 'Ingredients or Warning Text (comma-separated)'}
            </label>
            <textarea
              id="ocr-ingredients-text"
              rows={3}
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder={
                mode === 'material_tag'
                  ? 'e.g. PVC, phthalates, small parts warning'
                  : 'e.g. Rolled oats, whole milk powder, honey, salt'
              }
              className="mt-1 w-full rounded-2xl border border-tendly-line bg-tendly-canvas p-3 text-xs text-tendly-ink focus:border-tendly-green focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-tendly-forest px-5 text-sm font-bold text-white transition active:scale-[0.98] hover:bg-tendly-forest/95 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Run Tendly Safety Check
          </button>
        </form>
      )}

      {/* Quick Test Presets */}
      <section className="rounded-[28px] border border-tendly-line bg-tendly-sage/65 p-4 sm:p-5 shadow-editorial">
        <h2 className="text-xs font-bold uppercase tracking-wider text-tendly-forest">
          Quick-Verify Sample Items
        </h2>
        <div className="mt-2.5 grid grid-cols-1 gap-2">
          {SAMPLE_SCAN_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => runPresetScan(preset)}
              className="flex min-h-[52px] items-center justify-between gap-2 rounded-2xl border border-tendly-line bg-white px-3.5 py-2.5 text-left transition active:scale-[0.98] hover:border-tendly-green hover:bg-tendly-mint-soft"
            >
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-tendly-ink">{preset.label}</div>
                <div className="truncate text-[11px] text-tendly-muted">{preset.subtitle}</div>
              </div>
              <span className="shrink-0 rounded-full bg-tendly-sage px-2.5 py-1 text-[11px] font-semibold capitalize text-tendly-forest">
                {preset.category}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
