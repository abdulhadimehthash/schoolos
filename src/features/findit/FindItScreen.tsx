import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  MapPin,
  CheckCircle2,
  Package,
  BookOpen,
  CreditCard,
  Laptop,
  PenTool,
  Umbrella,
  ShieldAlert,
  Trash2,
  ImagePlus,
} from 'lucide-react';
import { useSchoolOS } from '../../store/SchoolOSContext';
import type { FindItCategory, FindItItem, FindItStage } from '../../types';
import { formatDateLabel, formatINRCompact, todayISO, toPaise } from '../../utils/money';
import { ScreenHeader } from '../../layout/ScreenHeader';
import {
  Button,
  Card,
  Chip,
  ConfirmDialog,
  EmptyState,
  Field,
  inputClass,
} from '../../components/ui/Primitives';
import { Sheet } from '../../components/ui/Dialog';
import { useToast } from '../../components/ui/Toast';

const CATEGORIES: FindItCategory[] = [
  'Electronics',
  'Books & Notes',
  'ID & Cards',
  'Stationery',
  'Accessories',
  'Other',
];

const STAGES: { id: FindItStage; label: string }[] = [
  { id: 'reported', label: 'Reported' },
  { id: 'found', label: 'Found by someone' },
  { id: 'verified', label: 'Ownership verified' },
  { id: 'handed_to_staff', label: 'Handed to staff/warden' },
  { id: 'owner_confirmed', label: 'Owner confirmed' },
  { id: 'resolved', label: 'Resolved' },
];

function CategoryIcon({ category }: { category: FindItCategory }) {
  switch (category) {
    case 'Electronics':
      return <Laptop className="h-5 w-5" />;
    case 'Books & Notes':
      return <BookOpen className="h-5 w-5" />;
    case 'ID & Cards':
      return <CreditCard className="h-5 w-5" />;
    case 'Stationery':
      return <PenTool className="h-5 w-5" />;
    case 'Accessories':
      return <Umbrella className="h-5 w-5" />;
    default:
      return <Package className="h-5 w-5" />;
  }
}

export const FindItScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { store, addFindItItem, updateFindItStage, deleteFindItItem } = useSchoolOS();
  const { showToast } = useToast();

  const [filter, setFilter] = useState<'all' | 'lost' | 'found' | 'reward' | 'resolved'>('all');
  const [reportOpen, setReportOpen] = useState(false);
  const [detailItem, setDetailItem] = useState<FindItItem | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Report form
  const [reportType, setReportType] = useState<'lost' | 'found'>('lost');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<FindItCategory>('Electronics');
  const [location, setLocation] = useState('');
  const [date, setDate] = useState(todayISO());
  const [rewardStr, setRewardStr] = useState('');
  const [description, setDescription] = useState('');
  const [privateDetails, setPrivateDetails] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);

  const filteredItems = useMemo(() => {
    return store.findItItems.filter((item) => {
      if (filter === 'lost') return item.type === 'lost' && item.stage !== 'resolved';
      if (filter === 'found') return (item.type === 'found' || item.stage === 'found') && item.stage !== 'resolved';
      if (filter === 'reward') return item.rewardPaise > 0 && item.stage !== 'resolved';
      if (filter === 'resolved') return item.stage === 'resolved';
      return true;
    });
  }, [store.findItItems, filter]);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setImageDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !location.trim()) return;
    addFindItItem({
      type: reportType,
      name: name.trim(),
      category,
      location: location.trim(),
      date,
      rewardPaise: reportType === 'lost' && rewardStr ? toPaise(rewardStr) : 0,
      description: description.trim(),
      privateDetails: reportType === 'lost' ? privateDetails.trim() || undefined : undefined,
      imageDataUrl,
      stage: 'reported',
      reportedBy: store.profile.name,
      finderName: reportType === 'found' ? store.profile.name : undefined,
    });
    setReportOpen(false);
    setName('');
    setLocation('');
    setRewardStr('');
    setDescription('');
    setPrivateDetails('');
    setImageDataUrl(undefined);
    showToast(`${reportType === 'lost' ? 'Lost' : 'Found'} item posted`);
  };

  const advanceStage = (item: FindItItem) => {
    const idx = STAGES.findIndex((s) => s.id === item.stage);
    if (idx < 0 || idx >= STAGES.length - 1) return;
    const nextStage = STAGES[idx + 1].id;
    updateFindItStage(
      item.id,
      nextStage,
      nextStage === 'found' ? item.finderName || store.profile.name : undefined
    );
    setDetailItem({ ...item, stage: nextStage });
    showToast(`Stage updated: ${STAGES[idx + 1].label}`);
  };

  return (
    <div>
      <ScreenHeader
        title="FindIt"
        subtitle="Campus lost & found recovery"
        onBack={onBack}
        right={
          <Button size="sm" onClick={() => setReportOpen(true)}>
            <Plus className="h-4 w-4" />
            Report
          </Button>
        }
      />

      <div className="space-y-4 p-4">
        {/* Voluntary Reward Policy Note */}
        <div className="flex items-start gap-2.5 rounded-2xl border border-border bg-card px-3.5 py-2.5 text-xs text-muted">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#B8631B]" />
          <span>
            Rewards are voluntary & settled offline. All found items must be returned even with no reward.
          </span>
        </div>

        {/* Filter Chips */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {[
            { id: 'all', label: 'All' },
            { id: 'lost', label: 'Lost' },
            { id: 'found', label: 'Found' },
            { id: 'reward', label: 'Reward offered' },
            { id: 'resolved', label: 'Resolved' },
          ].map((f) => (
            <Chip
              key={f.id}
              active={filter === f.id}
              onClick={() => setFilter(f.id as typeof filter)}
            >
              {f.label}
            </Chip>
          ))}
        </div>

        {/* Feed */}
        {filteredItems.length === 0 ? (
          <EmptyState
            icon={<Search className="h-6 w-6" />}
            title="No items in this view"
            description="Report a lost or found item on campus to help classmates recover belongings."
            action={
              <Button size="sm" onClick={() => setReportOpen(true)}>
                <Plus className="h-4 w-4" /> Report item
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {filteredItems.map((item) => {
              const stageLabel = STAGES.find((s) => s.id === item.stage)?.label ?? item.stage;
              return (
                <Card key={item.id} className="space-y-3 p-4">
                  <div className="flex items-start gap-3">
                    {item.imageDataUrl ? (
                      <img
                        src={item.imageDataUrl}
                        alt={item.name}
                        className="h-14 w-14 shrink-0 rounded-xl border border-border object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#FCEEE0] text-[#B8631B]">
                        <CategoryIcon category={item.category} />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setDetailItem(item)}
                          className="text-left font-display text-base font-bold text-charcoal hover:underline cursor-pointer"
                        >
                          {item.name}
                        </button>
                        {item.rewardPaise > 0 && (
                          <span className="shrink-0 rounded-full bg-butter px-2.5 py-0.5 text-[11px] font-bold text-charcoal tabular-nums">
                            {formatINRCompact(item.rewardPaise)} reward
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" /> {item.location}
                        </span>
                        <span>·</span>
                        <span>{formatDateLabel(item.date)}</span>
                      </div>

                      <div className="mt-2 flex items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            item.type === 'lost'
                              ? 'bg-danger-bg text-danger'
                              : 'bg-success-bg text-success'
                          }`}
                        >
                          {item.type}
                        </span>
                        <span className="rounded-full bg-cream px-2 py-0.5 text-[10px] font-semibold text-charcoal">
                          {stageLabel}
                        </span>
                      </div>
                    </div>
                  </div>

                  {item.description && (
                    <p className="text-xs leading-relaxed text-muted">{item.description}</p>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1">
                    {item.type === 'lost' && item.stage === 'reported' ? (
                      <Button
                        size="sm"
                        fullWidth
                        onClick={() => {
                          updateFindItStage(item.id, 'found', store.profile.name);
                          showToast('Marked as Found! Owner will verify details.');
                        }}
                      >
                        I Found This
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="secondary"
                        fullWidth
                        onClick={() => setDetailItem(item)}
                      >
                        View recovery steps
                      </Button>
                    )}

                    <button
                      type="button"
                      onClick={() => setDeleteId(item.id)}
                      aria-label={`Delete ${item.name}`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border text-muted hover:bg-danger-bg hover:text-danger cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Report Lost / Found Sheet */}
      <Sheet open={reportOpen} onClose={() => setReportOpen(false)} title="Report campus item">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(['lost', 'found'] as const).map((t) => (
              <Chip key={t} active={reportType === t} onClick={() => setReportType(t)} className="justify-center">
                {t === 'lost' ? 'I Lost Something' : 'I Found Something'}
              </Chip>
            ))}
          </div>

          <Field label="Item name">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Casio Scientific Calculator"
              required
              className={inputClass}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Category">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as FindItCategory)}
                className={inputClass}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Date">
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className={inputClass}
              />
            </Field>
          </div>

          <Field label="Last-seen / found location">
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Physics Lab, Canteen"
              required
              className={inputClass}
            />
          </Field>

          {reportType === 'lost' && (
            <Field label="Optional reward (₹)" hint="Voluntary">
              <input
                type="number"
                min="0"
                step="10"
                value={rewardStr}
                onChange={(e) => setRewardStr(e.target.value)}
                placeholder="0"
                className={`${inputClass} tabular-nums`}
              />
            </Field>
          )}

          <Field label="Public description">
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Color, brand, visible marks..."
              className={`${inputClass} py-2.5`}
            />
          </Field>

          {reportType === 'lost' && (
            <Field
              label="Private verification detail"
              hint="Hidden from public feed"
            >
              <input
                type="text"
                value={privateDetails}
                onChange={(e) => setPrivateDetails(e.target.value)}
                placeholder="e.g. Initials inside cover"
                className={inputClass}
              />
            </Field>
          )}

          <Field label="Photo preview" hint="Optional">
            <label className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-cream/60 px-3 text-xs font-medium text-muted hover:text-charcoal cursor-pointer">
              <ImagePlus className="h-4 w-4" />
              <span>{imageDataUrl ? 'Change image' : 'Upload photo'}</span>
              <input type="file" accept="image/*" onChange={handleImagePick} className="hidden" />
            </label>
            {imageDataUrl && (
              <img
                src={imageDataUrl}
                alt="Preview"
                className="mt-2 h-24 w-24 rounded-xl border border-border object-cover"
              />
            )}
          </Field>

          <Button type="submit" fullWidth>
            Submit report
          </Button>
        </form>
      </Sheet>

      {/* Recovery Workflow Detail Sheet */}
      <Sheet
        open={Boolean(detailItem)}
        onClose={() => setDetailItem(null)}
        title={detailItem?.name ?? 'Recovery status'}
      >
        {detailItem && (
          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-cream/60 p-3 text-xs space-y-1">
              <p>
                <span className="text-muted">Reported by:</span>{' '}
                <span className="font-semibold text-charcoal">{detailItem.reportedBy}</span>
              </p>
              {detailItem.finderName && (
                <p>
                  <span className="text-muted">Finder:</span>{' '}
                  <span className="font-semibold text-charcoal">{detailItem.finderName}</span>
                </p>
              )}
              <p>
                <span className="text-muted">Location:</span>{' '}
                <span className="font-semibold text-charcoal">{detailItem.location}</span>
              </p>
            </div>

            <div className="space-y-2">
              <p className="font-display text-xs font-bold uppercase tracking-wider text-muted">
                Recovery pipeline
              </p>
              <div className="space-y-2">
                {STAGES.map((st, idx) => {
                  const currentIdx = STAGES.findIndex((s) => s.id === detailItem.stage);
                  const done = idx <= currentIdx;
                  const active = idx === currentIdx;
                  return (
                    <div
                      key={st.id}
                      className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-xs ${
                        active
                          ? 'border-butter bg-butter-soft/60 font-semibold text-charcoal'
                          : done
                            ? 'border-border bg-card text-charcoal'
                            : 'border-border/60 bg-cream/40 text-muted'
                      }`}
                    >
                      <CheckCircle2
                        className={`h-4 w-4 shrink-0 ${
                          done ? 'text-success' : 'text-border'
                        }`}
                      />
                      <span>{st.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {detailItem.stage !== 'resolved' && (
              <Button fullWidth onClick={() => advanceStage(detailItem)}>
                Advance to next stage
              </Button>
            )}
          </div>
        )}
      </Sheet>

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) {
            deleteFindItItem(deleteId);
            showToast('Item removed');
          }
        }}
        title="Remove FindIt post?"
        description="This item listing will be deleted."
        confirmLabel="Remove"
      />
    </div>
  );
};
