import React from 'react';
import { Modal } from './Dialog';

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}> = ({ children, className = '', onClick }) => {
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`w-full text-left rounded-2xl border border-border bg-card p-4 transition-transform active:scale-[0.99] ${className}`}
      >
        {children}
      </button>
    );
  }
  return (
    <div className={`rounded-2xl border border-border bg-card p-4 ${className}`}>
      {children}
    </div>
  );
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  children,
  type = 'button',
  ...rest
}) => {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none cursor-pointer';
  const sizes = size === 'sm' ? 'min-h-[38px] px-3.5 text-xs' : 'min-h-[44px] px-4 text-sm';
  const variants = {
    primary: 'bg-butter text-charcoal border border-[#E6D36A] hover:bg-[#EFE07E] font-semibold',
    secondary: 'bg-cream text-charcoal border border-border hover:bg-[#F3F1EA]',
    ghost: 'bg-transparent text-charcoal hover:bg-cream',
    danger: 'bg-danger-bg text-danger border border-red-200 hover:bg-red-100 font-semibold',
  };

  return (
    <button
      type={type}
      className={`${base} ${sizes} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};

export const Chip: React.FC<{
  active?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
  className?: string;
}> = ({ active, onClick, children, className = '' }) => (
  <button
    type="button"
    onClick={onClick}
    className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors cursor-pointer ${
      active
        ? 'border-charcoal bg-charcoal text-white'
        : 'border-border bg-card text-muted hover:text-charcoal'
    } ${className}`}
  >
    {children}
  </button>
);

export const Tabs: React.FC<{
  tabs: { id: string; label: string; count?: number }[];
  activeId: string;
  onChange: (id: string) => void;
}> = ({ tabs, activeId, onChange }) => (
  <div className="flex rounded-xl border border-border bg-cream p-1">
    {tabs.map((tab) => {
      const active = tab.id === activeId;
      return (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className={`flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition-all cursor-pointer ${
            active ? 'bg-card text-charcoal border border-border/80' : 'text-muted hover:text-charcoal'
          }`}
        >
          <span>{tab.label}</span>
          {typeof tab.count === 'number' && (
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                active ? 'bg-butter text-charcoal' : 'bg-border/60 text-muted'
              }`}
            >
              {tab.count}
            </span>
          )}
        </button>
      );
    })}
  </div>
);

export const ProgressBar: React.FC<{
  value: number;
  max: number;
  colorClass?: string;
  heightClass?: string;
}> = ({ value, max, colorClass = 'bg-butter', heightClass = 'h-2.5' }) => {
  const pct = max > 0 ? Math.min(100, Math.max(0, Math.round((value / max) * 100))) : 0;
  return (
    <div className={`w-full overflow-hidden rounded-full bg-cream border border-border/70 ${heightClass}`}>
      <div
        className={`h-full rounded-full transition-all duration-500 ease-out ${colorClass}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
};

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-10 text-center">
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-cream text-muted">
      {icon}
    </div>
    <p className="font-display text-base font-semibold text-charcoal">{title}</p>
    <p className="mt-1 max-w-[260px] text-xs leading-relaxed text-muted">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const Field: React.FC<{
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}> = ({ label, hint, error, children }) => (
  <div className="space-y-1.5">
    <div className="flex items-baseline justify-between gap-2">
      <label className="block text-xs font-semibold text-charcoal">{label}</label>
      {hint && <span className="text-[11px] text-muted">{hint}</span>}
    </div>
    {children}
    {error && <p className="text-xs font-medium text-danger">{error}</p>}
  </div>
);

export const inputClass =
  'w-full min-h-[44px] rounded-xl border border-border bg-cream/60 px-3.5 text-sm text-charcoal placeholder:text-muted/70 focus:border-charcoal focus:bg-card focus:outline-none transition-colors';

export const ConfirmDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
}> = ({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  danger = true,
}) => (
  <Modal open={open} onClose={onClose} title={title}>
    <p className="text-sm leading-relaxed text-muted">{description}</p>
    <div className="mt-5 flex gap-2.5">
      <Button variant="secondary" fullWidth onClick={onClose} autoFocus>
        Cancel
      </Button>
      <Button
        variant={danger ? 'danger' : 'primary'}
        fullWidth
        onClick={() => {
          onConfirm();
          onClose();
        }}
      >
        {confirmLabel}
      </Button>
    </div>
  </Modal>
);
