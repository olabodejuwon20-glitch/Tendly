import React, { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type { ChildProfile } from '../types/tendly';
import { COMMON_ALLERGIES, COMMON_SENSITIVITIES } from '../types/tendly';
import { calculateAgeMonths } from '../lib/safetyEngine';

interface ChildProfileModalProps {
  isOpen: boolean;
  editingChild: ChildProfile | null;
  canDelete: boolean;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    name: string;
    birth_date: string;
    allergies: string[];
    sensitivities: string[];
  }) => void;
  onDelete?: (childId: string) => void;
}

export const ChildProfileModal: React.FC<ChildProfileModalProps> = ({
  isOpen,
  editingChild,
  canDelete,
  onClose,
  onSave,
  onDelete,
}) => {
  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [allergies, setAllergies] = useState<string[]>([]);
  const [sensitivities, setSensitivities] = useState<string[]>([]);
  const [customAllergy, setCustomAllergy] = useState('');
  const [customSensitivity, setCustomSensitivity] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingChild) {
      setName(editingChild.name);
      setBirthDate(editingChild.birth_date);
      setAllergies(editingChild.allergies);
      setSensitivities(editingChild.sensitivities);
    } else {
      const defaultBirth = new Date();
      defaultBirth.setUTCMonth(defaultBirth.getUTCMonth() - 10);
      setName('');
      setBirthDate(defaultBirth.toISOString().slice(0, 10));
      setAllergies([]);
      setSensitivities(['pvc', 'bpa']);
    }
    setCustomAllergy('');
    setCustomSensitivity('');
    setError(null);
  }, [isOpen, editingChild]);

  if (!isOpen) return null;

  const toggleItem = (list: string[], setter: (next: string[]) => void, id: string) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const addCustomTag = (
    value: string,
    clear: (v: string) => void,
    list: string[],
    setter: (next: string[]) => void
  ) => {
    const clean = value.trim().toLowerCase();
    if (!clean) return;
    if (!list.includes(clean)) {
      setter([...list, clean]);
    }
    clear('');
  };

  const ageMonths = birthDate ? calculateAgeMonths(birthDate) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your child’s name.');
      return;
    }
    if (!birthDate) {
      setError('Please enter a birth date so Tendly can calculate age-gated rules.');
      return;
    }

    onSave({
      id: editingChild?.id,
      name: name.trim(),
      birth_date: birthDate,
      allergies,
      sensitivities,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-900/40 backdrop-blur-[2px] sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="child-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up max-h-[90dvh] w-full max-w-[430px] overflow-y-auto overscroll-contain rounded-t-[28px] bg-white p-5 pb-safe shadow-2xl sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-tendly-line sm:hidden" />
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-tendly-forest">
              Tendly Grow Profile
            </span>
            <h2 id="child-modal-title" className="font-heading text-xl font-extrabold text-tendly-ink">
              {editingChild ? `Edit ${editingChild.name}` : 'Add Child Profile'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close child profile modal"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-tendly-canvas text-tendly-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mt-3 rounded-2xl bg-tendly-crimson-soft px-3.5 py-2.5 text-xs font-medium text-tendly-crimson">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="child-name-input" className="block text-xs font-semibold text-tendly-subink">
                Child Name
              </label>
              <input
                id="child-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Leo"
                className="mt-1 min-h-[44px] w-full rounded-2xl border border-tendly-line bg-tendly-canvas/40 px-3.5 text-sm text-tendly-ink focus:border-tendly-green focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="child-dob-input" className="block text-xs font-semibold text-tendly-subink">
                  Birth Date
                </label>
                <span className="rounded-full bg-tendly-mint px-2 py-0.5 text-[10px] font-bold text-tendly-forest">
                  {ageMonths}m
                </span>
              </div>
              <input
                id="child-dob-input"
                type="date"
                max={new Date().toISOString().slice(0, 10)}
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-2xl border border-tendly-line bg-tendly-canvas/40 px-3 text-sm text-tendly-ink focus:border-tendly-green focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Allergies & Dietary Restrictions */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-tendly-muted">
              Allergies &amp; Dietary Triggers
            </label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {COMMON_ALLERGIES.map((item) => {
                const selected = allergies.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleItem(allergies, setAllergies, item.id)}
                    className={`min-h-[44px] rounded-full px-3.5 text-xs font-semibold transition ${
                      selected
                        ? 'bg-tendly-crimson text-white shadow-sm'
                        : 'border border-tendly-line bg-tendly-canvas/40 text-tendly-ink hover:bg-tendly-crimson-soft/50'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
              {allergies
                .filter((a) => !COMMON_ALLERGIES.some((c) => c.id === a))
                .map((custom) => (
                  <button
                    key={custom}
                    type="button"
                    onClick={() => toggleItem(allergies, setAllergies, custom)}
                    className="min-h-[44px] rounded-full bg-tendly-crimson px-3.5 text-xs font-semibold text-white"
                  >
                    {custom} ×
                  </button>
                ))}
            </div>

            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={customAllergy}
                onChange={(e) => setCustomAllergy(e.target.value)}
                placeholder="Add custom allergy (e.g. mustard, kiwi)"
                className="min-h-[44px] flex-1 rounded-full border border-tendly-line bg-tendly-canvas/40 px-3.5 text-xs focus:border-tendly-green focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() =>
                  addCustomTag(customAllergy, setCustomAllergy, allergies, setAllergies)
                }
                aria-label="Add custom allergy"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-tendly-mint text-tendly-forest"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Material & Chemical Sensitivities */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-tendly-muted">
              Material &amp; Chemical Sensitivities
            </label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {COMMON_SENSITIVITIES.map((item) => {
                const selected = sensitivities.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleItem(sensitivities, setSensitivities, item.id)}
                    className={`min-h-[44px] rounded-full px-3.5 text-xs font-semibold transition ${
                      selected
                        ? 'bg-tendly-forest text-white shadow-sm'
                        : 'border border-tendly-line bg-tendly-canvas/40 text-tendly-ink hover:bg-tendly-mint-soft'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
              {sensitivities
                .filter((s) => !COMMON_SENSITIVITIES.some((c) => c.id === s))
                .map((custom) => (
                  <button
                    key={custom}
                    type="button"
                    onClick={() => toggleItem(sensitivities, setSensitivities, custom)}
                    className="min-h-[44px] rounded-full bg-tendly-forest px-3.5 text-xs font-semibold text-white"
                  >
                    {custom} ×
                  </button>
                ))}
            </div>

            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={customSensitivity}
                onChange={(e) => setCustomSensitivity(e.target.value)}
                placeholder="Add custom sensitivity (e.g. latex, lanolin)"
                className="min-h-[44px] flex-1 rounded-full border border-tendly-line bg-tendly-canvas/40 px-3.5 text-xs focus:border-tendly-green focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() =>
                  addCustomTag(
                    customSensitivity,
                    setCustomSensitivity,
                    sensitivities,
                    setSensitivities
                  )
                }
                aria-label="Add custom sensitivity"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-tendly-mint text-tendly-forest"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            {editingChild && canDelete && onDelete && (
              <button
                type="button"
                onClick={() => onDelete(editingChild.id)}
                className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-full bg-tendly-crimson-soft px-4 text-xs font-bold text-tendly-crimson"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
            )}
            <button
              type="submit"
              className="min-h-[48px] flex-1 rounded-full bg-tendly-green-dark px-5 text-sm font-bold text-white transition hover:bg-tendly-forest"
            >
              {editingChild ? 'Save Changes' : 'Create Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
