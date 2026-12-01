import React from 'react';
import { ArrowLeft } from 'lucide-react';

export const ScreenHeader: React.FC<{
  title: string;
  subtitle?: string;
  onBack: () => void;
  right?: React.ReactNode;
}> = ({ title, subtitle, onBack, right }) => (
  <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border/80 bg-cream/95 px-4 py-3 backdrop-blur-sm">
    <div className="flex min-w-0 items-center gap-2.5">
      <button
        type="button"
        onClick={onBack}
        aria-label="Go back"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-charcoal transition-transform active:scale-95 cursor-pointer"
      >
        <ArrowLeft className="h-5 w-5" />
      </button>
      <div className="min-w-0">
        <h1 className="truncate font-display text-lg font-bold tracking-tight text-charcoal">
          {title}
        </h1>
        {subtitle && <p className="truncate text-xs text-muted">{subtitle}</p>}
      </div>
    </div>
    {right && <div className="shrink-0">{right}</div>}
  </header>
);
