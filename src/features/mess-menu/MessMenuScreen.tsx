import React, { useMemo, useState } from 'react';
import { Star, Utensils, MessageSquarePlus } from 'lucide-react';
import { useSchoolOS } from '../../store/SchoolOSContext';
import type { MessDay, MessFeedbackCategory, MessMealType } from '../../types';
import { formatDateLabel, todayISO } from '../../utils/money';
import { ScreenHeader } from '../../layout/ScreenHeader';
import { Button, Card, Chip, Field, inputClass } from '../../components/ui/Primitives';
import { Sheet } from '../../components/ui/Dialog';
import { useToast } from '../../components/ui/Toast';

const DAYS: MessDay[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MEALS: MessMealType[] = ['Breakfast', 'Lunch', 'Evening snacks', 'Dinner'];
const FEEDBACK_CATEGORIES: MessFeedbackCategory[] = [
  'taste',
  'quality',
  'quantity',
  'hygiene',
  'variety',
];

function getTodayDay(): MessDay {
  const idx = new Date().getDay(); // 0=Sun, 1=Mon...
  return idx === 0 ? 'Sun' : DAYS[idx - 1];
}

export const MessMenuScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { store, addMessFeedback } = useSchoolOS();
  const { showToast } = useToast();

  const todayDay = getTodayDay();
  const [selectedDay, setSelectedDay] = useState<MessDay>(todayDay);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Feedback form
  const [meal, setMeal] = useState<MessMealType>('Breakfast');
  const [foodItem, setFoodItem] = useState('');
  const [rating, setRating] = useState(4);
  const [category, setCategory] = useState<MessFeedbackCategory>('taste');
  const [comment, setComment] = useState('');

  const dayMenu = store.messMenu.find((m) => m.day === selectedDay) ?? store.messMenu[0];

  const { avgByMeal, topComplaintCategory } = useMemo(() => {
    const mealStats: Record<MessMealType, { sum: number; count: number }> = {
      Breakfast: { sum: 0, count: 0 },
      Lunch: { sum: 0, count: 0 },
      'Evening snacks': { sum: 0, count: 0 },
      Dinner: { sum: 0, count: 0 },
    };
    const catCount = new Map<MessFeedbackCategory, number>();

    for (const fb of store.messFeedback) {
      mealStats[fb.meal].sum += fb.rating;
      mealStats[fb.meal].count += 1;
      if (fb.rating <= 3) {
        catCount.set(fb.category, (catCount.get(fb.category) ?? 0) + 1);
      }
    }

    let topCat: string = 'None yet';
    let maxC = 0;
    for (const [k, v] of catCount.entries()) {
      if (v > maxC) {
        maxC = v;
        topCat = k;
      }
    }

    return { avgByMeal: mealStats, topComplaintCategory: topCat };
  }, [store.messFeedback]);

  const openFeedbackForMeal = (m: MessMealType) => {
    setMeal(m);
    const items = dayMenu.meals[m] ?? [];
    setFoodItem(items[0] ?? '');
    setRating(4);
    setCategory('taste');
    setComment('');
    setSheetOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!foodItem.trim()) return;
    addMessFeedback({
      date: todayISO(),
      day: selectedDay,
      meal,
      foodItem: foodItem.trim(),
      rating,
      category,
      comment: comment.trim() || `${rating}/5 rating for ${foodItem.trim()}`,
    });
    setSheetOpen(false);
    showToast('Mess feedback saved locally');
  };

  return (
    <div>
      <ScreenHeader
        title="Mess Menu"
        subtitle="Hostel Kerala menu & meal ratings"
        onBack={onBack}
        right={
          <Button size="sm" onClick={() => openFeedbackForMeal('Lunch')}>
            <MessageSquarePlus className="h-4 w-4" />
            Rate
          </Button>
        }
      />

      <div className="space-y-4 p-4">
        {/* Mon-Sun Switcher */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {DAYS.map((d) => {
            const isToday = d === todayDay;
            return (
              <Chip
                key={d}
                active={selectedDay === d}
                onClick={() => setSelectedDay(d)}
              >
                {d}
                {isToday && (
                  <span className="ml-0.5 rounded-full bg-butter px-1.5 py-0.5 text-[9px] font-bold text-charcoal">
                    Today
                  </span>
                )}
              </Chip>
            );
          })}
        </div>

        {/* Aggregated Summary */}
        <Card className="space-y-2.5 bg-card">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xs font-bold uppercase tracking-wider text-muted">
              Hostel rating summary
            </h2>
            <span className="text-[11px] text-muted capitalize">
              Top issue: <strong className="text-charcoal">{topComplaintCategory}</strong>
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2 text-center">
            {MEALS.map((m) => {
              const st = avgByMeal[m];
              const avg = st.count > 0 ? (st.sum / st.count).toFixed(1) : '—';
              return (
                <div key={m} className="rounded-xl bg-cream px-2 py-2">
                  <p className="truncate text-[10px] text-muted">{m.split(' ')[0]}</p>
                  <p className="mt-0.5 flex items-center justify-center gap-0.5 font-display text-sm font-bold text-charcoal tabular-nums">
                    {avg}
                    <Star className="h-3 w-3 fill-butter text-warning" />
                  </p>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Meals for Selected Day */}
        <div className="space-y-3">
          {MEALS.map((m) => (
            <Card key={m} className="space-y-2.5 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F8EAE4] text-[#A84D2E]">
                    <Utensils className="h-4 w-4" />
                  </span>
                  <h3 className="font-display text-base font-bold text-charcoal">{m}</h3>
                </div>
                <Button size="sm" variant="secondary" onClick={() => openFeedbackForMeal(m)}>
                  Rate
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {dayMenu.meals[m].map((dish) => (
                  <span
                    key={dish}
                    className="rounded-xl border border-border bg-cream/60 px-2.5 py-1 text-xs font-medium text-charcoal"
                  >
                    {dish}
                  </span>
                ))}
              </div>
            </Card>
          ))}
        </div>

        {/* Recent Student Feedback */}
        <div className="space-y-2">
          <h2 className="font-display text-sm font-bold text-charcoal">
            Recent feedback ({store.messFeedback.length})
          </h2>
          <div className="space-y-2">
            {store.messFeedback.slice(0, 6).map((fb) => (
              <Card key={fb.id} className="p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-charcoal">
                    {fb.foodItem} · <span className="font-normal text-muted">{fb.meal} ({fb.day})</span>
                  </p>
                  <span className="flex items-center gap-0.5 text-xs font-bold text-charcoal tabular-nums">
                    {fb.rating} <Star className="h-3.5 w-3.5 fill-butter text-warning" />
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted">{fb.comment}</p>
                <p className="mt-1 text-[10px] uppercase tracking-wide text-muted">
                  {fb.category} · {formatDateLabel(fb.date)}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* Feedback Sheet */}
      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Rate mess meal">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Meal">
              <select
                value={meal}
                onChange={(e) => {
                  const nextMeal = e.target.value as MessMealType;
                  setMeal(nextMeal);
                  setFoodItem(dayMenu.meals[nextMeal]?.[0] ?? '');
                }}
                className={inputClass}
              >
                {MEALS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Focus">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as MessFeedbackCategory)}
                className={inputClass}
              >
                {FEEDBACK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Food item">
            <input
              type="text"
              value={foodItem}
              onChange={(e) => setFoodItem(e.target.value)}
              placeholder="e.g. Puttu & Kadala"
              required
              className={inputClass}
            />
          </Field>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-charcoal">Rating</label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`${star} stars`}
                  className={`flex h-11 flex-1 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                    star <= rating
                      ? 'border-butter bg-butter-soft text-warning'
                      : 'border-border bg-cream text-muted'
                  }`}
                >
                  <Star className={`h-5 w-5 ${star <= rating ? 'fill-butter' : ''}`} />
                </button>
              ))}
            </div>
          </div>

          <Field label="Suggestion / comment" hint="Optional">
            <textarea
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share honest feedback..."
              className={`${inputClass} py-2.5`}
            />
          </Field>

          <Button type="submit" fullWidth>
            Submit feedback
          </Button>
        </form>
      </Sheet>
    </div>
  );
};
