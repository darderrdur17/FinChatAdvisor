import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Gamepad2,
  Home,
  LogOut,
  Menu,
  MessageCircle,
  Newspaper,
  Sparkles,
  TrendingUp,
  UserRound,
  X,
} from 'lucide-react';
import { authApi, getDisplayName } from '../lib/api';
import { clearAuthSession, getAuthUser, subscribeAuthChange } from '../lib/session';
import AuthModal from './AuthModal';
import { Button, Modal } from './ui';

const NAVIGATION = [
  { name: 'Home', href: '/', icon: Home, end: true },
  { name: 'Chat', href: '/chat', icon: MessageCircle },
  { name: 'Dashboard', href: '/dashboard', icon: BarChart3 },
  { name: 'Games', href: '/games', icon: Gamepad2 },
  { name: 'News', href: '/news', icon: Newspaper },
];

function Brand({ compact = false }) {
  return (
    <Link to="/" className="flex items-center gap-2.5 rounded-xl" aria-label="FinChatAdvisor home">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 shadow-sm">
        <TrendingUp className="h-5 w-5 text-white" aria-hidden="true" />
      </span>
      {!compact && (
        <span className="text-[17px] font-bold tracking-tight text-slate-900">
          FinChat<span className="text-blue-600">Advisor</span>
        </span>
      )}
    </Link>
  );
}

function NavList({ onNavigate }) {
  const location = useLocation();
  const isActive = (item) =>
    item.end ? location.pathname === item.href : location.pathname.startsWith(item.href);

  return (
    <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Primary">
      {NAVIGATION.map((item) => {
        const active = isActive(item);
        return (
          <NavLink
            key={item.name}
            to={item.href}
            onClick={onNavigate}
            aria-current={active ? 'page' : undefined}
            className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              active
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {active && (
              <span
                className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-blue-600"
                aria-hidden="true"
              />
            )}
            <item.icon
              className={`h-5 w-5 ${active ? 'text-blue-600' : 'text-slate-500 group-hover:text-slate-700'}`}
              aria-hidden="true"
            />
            {item.name}
          </NavLink>
        );
      })}
    </nav>
  );
}

function AccountBox({ user, onOpenAuth, onSignOut, onDeleteAccount }) {
  if (user) {
    return (
      <div className="mb-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
        <div className="flex items-center gap-2">
          <UserRound className="h-4 w-4 text-blue-600" aria-hidden="true" />
          <span className="truncate text-sm font-semibold text-slate-800">{user.name}</span>
        </div>
        <p className="mt-0.5 truncate text-xs text-slate-500">{user.email}</p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-700"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign out
          </button>
          <button
            type="button"
            onClick={onDeleteAccount}
            className="text-xs font-semibold text-rose-700 underline-offset-2 hover:underline"
          >
            Delete account
          </button>
        </div>
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={onOpenAuth}
      className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
    >
      <UserRound className="h-4 w-4" aria-hidden="true" />
      Sign in / Create account
    </button>
  );
}

function SidebarFooter({ user, onOpenAuth, onSignOut, onDeleteAccount }) {
  return (
    <div className="border-t border-slate-100 p-4">
      <AccountBox
        user={user}
        onOpenAuth={onOpenAuth}
        onSignOut={onSignOut}
        onDeleteAccount={onDeleteAccount}
      />
      <div className="rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 p-4 text-white shadow-glow">
        <div className="mb-1.5 flex items-center gap-2">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span className="text-sm font-semibold">FinBot is ready</span>
        </div>
        <p className="text-xs leading-relaxed text-blue-100">
          Ask about budgeting, saving, credit or investing basics any time.
        </p>
        <Link
          to="/chat"
          className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-white underline-offset-2 hover:underline"
        >
          Ask a question
        </Link>
      </div>
      <p className="mt-3 px-1 text-[11px] leading-relaxed text-slate-500">
        Educational guidance only. Not licensed financial advice.
      </p>
    </div>
  );
}

const Layout = ({ children }) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [user, setUser] = useState(() => getAuthUser());
  const location = useLocation();
  const displayName = user?.name || getDisplayName();
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => subscribeAuthChange(() => setUser(getAuthUser())), []);

  const signOut = async () => {
    try {
      await authApi.logout();
    } catch (error) {
      // Clear locally even if the token already expired.
    }
    clearAuthSession();
    window.location.reload();
  };

  const deleteAccount = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await authApi.deleteAccount();
      clearAuthSession();
      setDeleteOpen(false);
      window.location.reload();
    } catch (error) {
      setDeleteError(
        error?.response?.data?.message || 'Could not delete your account. Please try again.',
      );
      setDeleting(false);
    }
  };

  const footerProps = {
    user,
    onOpenAuth: () => setAuthOpen(true),
    onSignOut: signOut,
    onDeleteAccount: () => {
      setDeleteError(null);
      setDeleteOpen(true);
    },
  };

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  return (
    <div className="min-h-screen bg-slate-50">
      <a
        href="#main-content"
        className="absolute left-4 top-4 z-[70] -translate-y-24 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lift transition-transform focus:translate-y-0"
      >
        Skip to content
      </a>

      {/* Mobile drawer */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${drawerOpen ? '' : 'invisible pointer-events-none'}`}
        aria-hidden={!drawerOpen}
      >
        <div
          className={`absolute inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity duration-200 ${
            drawerOpen ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={() => setDrawerOpen(false)}
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navigation"
          className={`absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-lift transition-transform duration-200 ${
            drawerOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
            <Brand />
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <NavList onNavigate={() => setDrawerOpen(false)} />
          <SidebarFooter {...footerProps} />
        </div>
      </div>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col border-r border-slate-200/80 bg-white lg:flex">
        <div className="flex items-center px-6 py-5">
          <Brand />
        </div>
        <NavList />
        <SidebarFooter {...footerProps} />
      </aside>

      {/* Main column */}
      <div className="lg:pl-72">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Brand />
          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            aria-label={`${initials}. Account menu for ${displayName}`}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-xs font-semibold text-blue-700"
            title={displayName}
          >
            {initials}
          </button>
        </header>

        <main id="main-content" className="min-h-[calc(100vh-3.5rem)] lg:min-h-screen">
          {children}
        </main>

        <footer className="border-t border-slate-200/80 px-6 py-5 text-center text-xs text-slate-500 lg:pb-6">
          <p>
            FinChatAdvisor · Financial literacy for everyone · Educational content, not licensed
            financial advice.
          </p>
          <nav aria-label="Legal" className="mt-2 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/privacy"
              className="rounded px-2 py-2 font-semibold text-blue-700 underline underline-offset-2 hover:text-blue-800"
            >
              Privacy policy
            </Link>
            <Link
              to="/chat"
              className="rounded px-2 py-2 font-semibold text-blue-700 underline underline-offset-2 hover:text-blue-800"
            >
              FinBot guide
            </Link>
          </nav>
        </footer>
      </div>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete your account?"
        description="This permanently removes your budget, expenses, goals and game scores. It cannot be undone."
        size="sm"
      >
        {deleteError && (
          <p role="alert" className="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">
            {deleteError}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => setDeleteOpen(false)} disabled={deleting}>
            Cancel
          </Button>
          <Button variant="danger" loading={deleting} onClick={deleteAccount}>
            Delete account
          </Button>
        </div>
      </Modal>
    </div>
  );
};

export default Layout;
