import React, { useState } from 'react';
import { GOAL_CATEGORIES, GOAL_CATEGORY_META } from '../../lib/constants';
import { Button, Field } from '../ui';

function defaultTargetDate() {
  const date = new Date();
  date.setMonth(date.getMonth() + 6);
  return date.toISOString().slice(0, 10);
}

/** Create a savings goal. Renders inside a Modal. */
export default function GoalForm({ onSubmit, onCancel, busy = false }) {
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('');
  const [targetDate, setTargetDate] = useState(defaultTargetDate());
  const [category, setCategory] = useState('emergency');
  const [error, setError] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = name.trim();
    const target = Number(targetAmount);
    const current = Number(currentAmount || 0);
    if (!trimmed) {
      setError('Give your goal a name, for example "Emergency fund".');
      return;
    }
    if (!Number.isFinite(target) || target <= 0) {
      setError('Enter a target amount greater than 0.');
      return;
    }
    if (!Number.isFinite(current) || current < 0) {
      setError('The amount saved so far cannot be negative.');
      return;
    }
    if (current > target) {
      setError('The amount saved so far cannot be more than the target.');
      return;
    }
    if (!targetDate) {
      setError('Pick a target date.');
      return;
    }
    setError('');
    onSubmit({
      goal: {
        name: trimmed,
        targetAmount: target,
        currentAmount: current,
        targetDate: new Date(`${targetDate}T00:00:00.000Z`).toISOString(),
        category,
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <Field label="Goal name" htmlFor="goal-name">
        <input
          id="goal-name"
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="input"
          placeholder="Emergency fund"
          maxLength={60}
          autoFocus
        />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Target amount" htmlFor="goal-target">
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-500">
              $
            </span>
            <input
              id="goal-target"
              type="number"
              min="1"
              step="1"
              inputMode="decimal"
              value={targetAmount}
              onChange={(event) => setTargetAmount(event.target.value)}
              className="input pl-7"
              placeholder="5000"
            />
          </div>
        </Field>
        <Field label="Already saved (optional)" htmlFor="goal-current">
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-500">
              $
            </span>
            <input
              id="goal-current"
              type="number"
              min="0"
              step="1"
              inputMode="decimal"
              value={currentAmount}
              onChange={(event) => setCurrentAmount(event.target.value)}
              className="input pl-7"
              placeholder="0"
            />
          </div>
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Target date" htmlFor="goal-date">
          <input
            id="goal-date"
            type="date"
            value={targetDate}
            onChange={(event) => setTargetDate(event.target.value)}
            className="input"
          />
        </Field>
        <Field label="Category" htmlFor="goal-category">
          <select
            id="goal-category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="input"
          >
            {GOAL_CATEGORIES.map((key) => (
              <option key={key} value={key}>
                {GOAL_CATEGORY_META[key].label}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {error && (
        <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700" role="alert">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2 pt-1">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" loading={busy}>
          Create goal
        </Button>
      </div>
    </form>
  );
}
