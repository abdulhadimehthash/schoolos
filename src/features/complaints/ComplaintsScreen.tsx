import React, { useMemo, useState } from 'react';
import {
  MessageSquareWarning,
  Plus,
  CheckCircle2,
  RotateCcw,
  Trash2,
  ImagePlus,
  Info,
} from 'lucide-react';
import { useSchoolOS } from '../../store/SchoolOSContext';
import type { ComplaintCategory, ComplaintStatus, ComplaintUrgency } from '../../types';
import { formatDateLabel } from '../../utils/money';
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

const COMPLAINT_CATEGORIES: ComplaintCategory[] = [
  'Water supply',
  'Electricity',
  'Bathroom',
  'Cleanliness',
  'Wi-Fi',
  'Room maintenance',
  'Food and mess',
  'Other',
];

const URGENCIES: ComplaintUrgency[] = ['Low', 'Medium', 'High'];

export const ComplaintsScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { store, addComplaint, updateComplaintStatus, deleteComplaint } = useSchoolOS();
  const { showToast } = useToast();

  const [statusFilter, setStatusFilter] = useState<'All' | ComplaintStatus>('All');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Form
  const [category, setCategory] = useState<ComplaintCategory>('Water supply');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState(`Room ${store.profile.room}`);
  const [urgency, setUrgency] = useState<ComplaintUrgency>('Medium');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);

  const filtered = useMemo(
    () =>
      store.complaints.filter((c) =>
        statusFilter === 'All' ? true : c.status === statusFilter
      ),
    [store.complaints, statusFilter]
  );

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
    if (!title.trim() || !location.trim()) return;
    addComplaint({
      category,
      title: title.trim(),
      description: description.trim(),
      location: location.trim(),
      urgency,
      imageDataUrl,
    });
    setSheetOpen(false);
    setTitle('');
    setDescription('');
    setImageDataUrl(undefined);
    showToast('Complaint logged locally');
  };

  const simulateNextStatus = (id: string, current: ComplaintStatus) => {
    const next: ComplaintStatus =
      current === 'Submitted' ? 'In Progress' : current === 'In Progress' ? 'Resolved' : 'Submitted';
    updateComplaintStatus(id, next);
    showToast(`Demo status updated to ${next}`);
  };

  return (
    <div>
      <ScreenHeader
        title="Hostel Complaints"
        subtitle={`Block B · Room ${store.profile.room}`}
        onBack={onBack}
        right={
          <Button size="sm" onClick={() => setSheetOpen(true)}>
            <Plus className="h-4 w-4" />
            New
          </Button>
        }
      />

      <div className="space-y-4 p-4">
        <div className="flex items-start gap-2.5 rounded-2xl border border-border bg-card px-3.5 py-2.5 text-xs text-muted">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-charcoal" />
          <span>
            Local demo log — complaints are saved on this device and not sent to a real hostel office.
          </span>
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {(['All', 'Submitted', 'In Progress', 'Resolved'] as const).map((st) => (
            <Chip
              key={st}
              active={statusFilter === st}
              onClick={() => setStatusFilter(st)}
            >
              {st}
            </Chip>
          ))}
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<MessageSquareWarning className="h-6 w-6" />}
            title="No complaints here"
            description="Log water, electricity, Wi-Fi, or room maintenance issues."
            action={
              <Button size="sm" onClick={() => setSheetOpen(true)}>
                <Plus className="h-4 w-4" /> New complaint
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((c) => (
              <Card key={c.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          c.status === 'Resolved'
                            ? 'bg-success-bg text-success'
                            : c.status === 'In Progress'
                              ? 'bg-warning-bg text-warning'
                              : 'bg-cream text-charcoal border border-border'
                        }`}
                      >
                        {c.status}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          c.urgency === 'High'
                            ? 'bg-danger-bg text-danger'
                            : 'bg-cream text-muted'
                        }`}
                      >
                        {c.urgency}
                      </span>
                      <span className="text-[11px] text-muted">{c.category}</span>
                    </div>

                    <h3 className="mt-1.5 font-display text-base font-bold text-charcoal">
                      {c.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-muted">
                      {c.location} · Created {formatDateLabel(c.createdAt)} · Updated{' '}
                      {formatDateLabel(c.updatedAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteId(c.id)}
                    aria-label={`Delete ${c.title}`}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-danger-bg hover:text-danger cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {c.description && <p className="text-xs text-muted">{c.description}</p>}

                {c.imageDataUrl && (
                  <img
                    src={c.imageDataUrl}
                    alt={c.title}
                    className="h-28 w-full rounded-xl border border-border object-cover"
                  />
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  {c.status !== 'Resolved' ? (
                    <Button
                      size="sm"
                      onClick={() => {
                        updateComplaintStatus(c.id, 'Resolved');
                        showToast('Marked as resolved');
                      }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Issue resolved
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        updateComplaintStatus(c.id, 'Submitted');
                        showToast('Complaint reopened');
                      }}
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Reopen
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => simulateNextStatus(c.id, c.status)}
                  >
                    Simulate update
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* New Complaint Sheet */}
      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Log hostel complaint">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
                className={inputClass}
              >
                {COMPLAINT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Urgency">
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as ComplaintUrgency)}
                className={inputClass}
              >
                {URGENCIES.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Title">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Tap leaking in bathroom"
              required
              className={inputClass}
            />
          </Field>

          <Field label="Room / Location">
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              required
              className={inputClass}
            />
          </Field>

          <Field label="Description">
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain the issue briefly..."
              className={`${inputClass} py-2.5`}
            />
          </Field>

          <Field label="Photo" hint="Optional">
            <label className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-cream/60 px-3 text-xs font-medium text-muted hover:text-charcoal cursor-pointer">
              <ImagePlus className="h-4 w-4" />
              <span>{imageDataUrl ? 'Change photo' : 'Attach photo'}</span>
              <input type="file" accept="image/*" onChange={handleImagePick} className="hidden" />
            </label>
          </Field>

          <Button type="submit" fullWidth>
            Submit complaint
          </Button>
        </form>
      </Sheet>

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) {
            deleteComplaint(deleteId);
            showToast('Complaint deleted');
          }
        }}
        title="Delete complaint?"
        description="This complaint entry will be removed."
        confirmLabel="Delete"
      />
    </div>
  );
};
