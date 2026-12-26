import React, { useState } from 'react';
import { BUDGET_CATEGORIES, CATEGORY_META } from '../../lib/constants';
import { Button, Field } from '../ui';

function todayISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
}

/** Log a single expense. Renders inside a Modal. */
export default function ExpenseForm({ onSubmit, onCancel, busy = false }) {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('food');
  const [date, setDate] = useState(todayISO());
  const [error, setError] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = description.trim();
    const numericAmount = Number(amount);
    if (!trimmed) {
      setError('Add a short description, for example "Weekly groceries".');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Enter an amount greater than 0.');
      return;
    }
    if (!date) {
      setError('Pick a date for this expense.');
      return;
    }
    setError('');
    onSubmit({
      expenses: [
        {
          description: trimmed,
          amount: Math.round(numericAmount * 100) / 100,
          category,
          // Anchor to midday so the date does not shift across time zones.
          date: new Date(`${date}T12:00:00`).toISOString(),
        },
      ],
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <Field label="Description" htmlFor="expense-description">
        <input
          id="expense-description"
          type="text"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          className="input"
          placeholder="Weekly groceries"
          maxLength={120}
          autoFocus
        />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Amount" htmlFor="expense-amount">
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400">
              $
            </span>
            <input
              id="expense-amount"
              type="number"
              min="0.01"
              step="0.01"
              inputMode="decimal"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              className="input pl-7"
              placeholder="0.00"
            />
          </div>
        </Field>
        <Field label="Category" htmlFor="expense-category">
          <select
            id="expense-category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="input"
          >
            {BUDGET_CATEGORIES.map((key) => (
              <option key={key} value={key}>
                {CATEGORY_META[key].label}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Date" htmlFor="expense-date">
        <input
          id="expense-date"
          type="date"
          value={date}
          max={todayISO()}
          onChange={(event) => setDate(event.target.value)}
          className="input"
        />
      </Field>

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
          Add expense
        </Button>
      </div>
    </form>
  );
}
