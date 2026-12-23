import { useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import type { TempUnit, WeatherBundle, WindUnit } from '../types/weather';
import { formatShareSummary } from '../utils/weatherUtils';

interface ShareModalProps {
  bundle: WeatherBundle;
  tempUnit: TempUnit;
  windUnit: WindUnit;
  onClose: () => void;
}

export function ShareModal({ bundle, tempUnit, windUnit, onClose }: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const summary = formatShareSummary(
    bundle.location.name,
    bundle.location.country,
    bundle.current,
    tempUnit,
    windUnit,
    bundle.isSampleData
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Share weather summary"
    >
      <div className="glass-panel w-full max-w-lg rounded-3xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
            Share Weather Summary
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="rounded-xl p-1.5 text-[var(--text-muted)] hover:bg-white/10 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <pre className="whitespace-pre-wrap rounded-2xl border border-white/10 bg-black/35 p-4 font-mono-num text-xs leading-relaxed text-[var(--text-secondary)]">
          {summary}
        </pre>

        <div className="mt-5 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/15 px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/10 hover:text-white"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="accent-button inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? 'Copied summary' : 'Copy summary'}
          </button>
        </div>
      </div>
    </div>
  );
}
