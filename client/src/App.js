import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Link, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { MotionConfig } from 'framer-motion';
import { Compass } from 'lucide-react';
import Layout from './components/Layout';
import ErrorBoundary from './components/ErrorBoundary';
import { Button, EmptyState, Page, PageLoader } from './components/ui';
import Home from './pages/Home';

const Chat = lazy(() => import('./pages/Chat'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Games = lazy(() => import('./pages/Games'));
const BudgetBlitz = lazy(() => import('./pages/BudgetBlitz'));
const QuizQuest = lazy(() => import('./pages/QuizQuest'));
const News = lazy(() => import('./pages/News'));
const Privacy = lazy(() => import('./pages/Privacy'));

function NotFound() {
  return (
    <Page>
      <div className="card mx-auto mt-10 max-w-lg">
        <EmptyState
          icon={Compass}
          titleAs="h1"
          title="Page not found"
          description="The page you were looking for does not exist. Let's get you back on track."
          action={
            <Link to="/" className="inline-flex">
              <Button>Back to home</Button>
            </Link>
          }
        />
      </div>
    </Page>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <Router>
          <div className="App">
            <Toaster
              position="top-center"
              toastOptions={{
                duration: 3500,
                style: {
                  background: '#0f172a',
                  color: '#f8fafc',
                  borderRadius: '12px',
                  fontSize: '14px',
                },
              }}
            />
            <Layout>
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/chat" element={<Chat />} />
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/games" element={<Games />} />
                  <Route path="/games/budget-blitz" element={<BudgetBlitz />} />
                  <Route path="/games/quiz-quest" element={<QuizQuest />} />
                  <Route path="/news" element={<News />} />
                  <Route path="/privacy" element={<Privacy />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </Layout>
          </div>
        </Router>
      </MotionConfig>
    </ErrorBoundary>
  );
}

export default App;
