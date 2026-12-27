import React, { useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { BUDGET_CATEGORIES, BUDGET_TEMPLATE, CATEGORY_META } from '../../lib/constants';
import { formatCurrency } from '../../lib/format';
import { Button, Field } from '../ui';

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

/** Create or edit the monthly budget. Renders inside a Modal. */
export default function BudgetForm({ initial, onSubmit, onCancel, busy = false }) {
  const [income, setIncome] = useState(String(initial?.monthlyIncome ?? 5000));
  const [amounts, setAmounts] = useState(() =>
    Object.fromEntries(BUDGET_CATEGORIES.map((key) => [key, initial?.categories?.[key] ?? ''])),
  );
  const [error, setError] = useState('');

  const total = useMemo(
    () => BUDGET_CATEGORIES.reduce((sum, key) => sum + toNumber(amounts[key]), 0),
    [amounts],
  );
  const numericIncome = toNumber(income);
  const remaining = numericIncome - total;

  const applyTemplate = () => {
    if (numericIncome <= 0) {
      setError('Enter your monthly income first, then apply the 50/30/20 template.');
      return;
    }
    setError('');
    setAmounts(
      Object.fromEntries(
        BUDGET_CATEGORIES.map((key) => [key, Math.round(numericIncome * BUDGET_TEMPLATE[key])]),
      ),
    );
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!(numericIncome > 0)) {
      setError('Enter a monthly income greater than 0.');
      return;
    }
    for (const key of BUDGET_CATEGORIES) {
      const value = Number(amounts[key] || 0);
      if (!Number.isFinite(value) || value < 0) {
        setError(`${CATEGORY_META[key].label} must be a positive amount.`);
        return;
      }
    }
    setError('');
    onSubmit({
      monthlyIncome: numericIncome,
      categories: Object.fromEntries(BUDGET_CATEGORIES.map((key) => [key, toNumber(amounts[key])])),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <Field label="Monthly income (after tax)" htmlFor="budget-income" className="flex-1">
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-500">
              $
            </span>
            <input
              id="budget-income"
              type="number"
              min="0"
              step="1"
              inputMode="decimal"
              value={income}
              onChange={(event) => setIncome(event.target.value)}
              className="input pl-7"
              placeholder="5000"
            />
          </div>
        </Field>
        <Button variant="secondary" onClick={applyTemplate} className="sm:mb-0.5">
          <Sparkles className="h-4 w-4 text-blue-600" aria-hidden="true" />
          Use 50/30/20 template
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {BUDGET_CATEGORIES.map((key) => (
          <Field key={key} label={CATEGORY_META[key].label} htmlFor={`budget-${key}`}>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-500">
                $
              </span>
              <input
                id={`budget-${key}`}
                type="number"
                min="0"
                step="1"
                inputMode="decimal"
                value={amounts[key]}
                onChange={(event) =>
                  setAmounts((previous) => ({ ...previous, [key]: event.target.value }))
                }
                className="input pl-7"
                placeholder="0"
              />
            </div>
          </Field>
        ))}
      </div>

      <div className="rounded-2xl bg-slate-50 p-4 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-slate-600">Total allocated</span>
          <span className="tabular font-semibold text-slate-900">{formatCurrency(total)}</span>
        </div>
        <div className="mt-1.5 flex items-center justify-between">
          <span className="text-slate-600">Unassigned</span>
          <span
            className={`tabular font-semibold ${remaining < 0 ? 'text-rose-700' : 'text-emerald-700'}`}
          >
            {formatCurrency(remaining)}
          </span>
        </div>
        {remaining < 0 && (
          <p className="mt-2 text-xs text-rose-700">
            Your budget is {formatCurrency(Math.abs(remaining))} above your income. You can still
            save it, but consider trimming a category.
          </p>
        )}
      </div>

      {error && (
        <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700" role="alert">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" loading={busy}>
          Save budget
        </Button>
      </div>
    </form>
  );
}
