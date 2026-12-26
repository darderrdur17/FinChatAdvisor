import React, { useState, useEffect } from 'react';
import { Modal, Button, Field } from './ui';
import { authApi, getErrorMessage } from '../lib/api';
import { setAuthSession } from '../lib/session';

const AuthModal = ({ open, onClose }) => {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) setError('');
  }, [open, mode]);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const payload = mode === 'register' ? { name, email, password } : { email, password };
      const data =
        mode === 'register' ? await authApi.register(payload) : await authApi.login(payload);
      setAuthSession(data);
      onClose?.();
      window.location.reload();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not sign in. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'register' ? 'Create your account' : 'Sign in'}
      description="Keep your budget, goals and game progress tied to your account."
    >
      <div
        className="mb-4 flex gap-2 rounded-xl bg-slate-100 p-1"
        role="tablist"
        aria-label="Auth mode"
      >
        {[
          ['login', 'Sign in'],
          ['register', 'Create account'],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={mode === value}
            onClick={() => setMode(value)}
            className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${
              mode === value
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error ? (
        <p role="alert" className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <form onSubmit={submit} className="space-y-4">
        {mode === 'register' && (
          <Field label="Your name" htmlFor="auth-name">
            <input
              id="auth-name"
              className="input"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              minLength={1}
              maxLength={60}
              autoComplete="name"
            />
          </Field>
        )}
        <Field label="Email" htmlFor="auth-email">
          <input
            id="auth-email"
            type="email"
            className="input"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            autoComplete="email"
          />
        </Field>
        <Field
          label="Password"
          htmlFor="auth-password"
          hint={mode === 'register' ? 'At least 8 characters' : undefined}
        >
          <input
            id="auth-password"
            type="password"
            className="input"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            minLength={mode === 'register' ? 8 : 1}
            maxLength={128}
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
          />
        </Field>
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? 'Please wait...' : mode === 'register' ? 'Create account' : 'Sign in'}
        </Button>
      </form>
    </Modal>
  );
};

export default AuthModal;
