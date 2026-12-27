import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  Brain,
  CheckCircle2,
  Gamepad2,
  MessageCircle,
  Newspaper,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { Button, Page } from '../components/ui';

const FEATURES = [
  {
    icon: MessageCircle,
    title: 'AI financial advisor',
    description:
      'Ask FinBot about budgeting, saving, credit or investing and get clear, actionable answers.',
    link: '/chat',
    cta: 'Open chat',
    iconClass: 'bg-blue-50 text-blue-600',
  },
  {
    icon: BarChart3,
    title: 'Smart dashboard',
    description: 'Set a budget, log expenses and track goals with live charts and health insights.',
    link: '/dashboard',
    cta: 'Open dashboard',
    iconClass: 'bg-emerald-50 text-emerald-700',
  },
  {
    icon: Gamepad2,
    title: 'Learning games',
    description: 'Practise real budgeting in Budget Blitz and test your knowledge in Quiz Quest.',
    link: '/games',
    cta: 'Play a game',
    iconClass: 'bg-violet-50 text-violet-600',
  },
  {
    icon: Newspaper,
    title: 'Financial news',
    description:
      'Follow market headlines and quotes, explained for people building financial literacy.',
    link: '/news',
    cta: 'Read news',
    iconClass: 'bg-amber-50 text-amber-700',
  },
];

const STEPS = [
  {
    title: 'Ask FinBot',
    description: 'Describe your situation in plain language and get a practical answer in seconds.',
  },
  {
    title: 'Track your money',
    description:
      'Build a budget, log spending and set goals. Your dashboard updates automatically.',
  },
  {
    title: 'Test yourself',
    description: 'Play Budget Blitz and Quiz Quest to turn what you read into habits you keep.',
  },
];

const FACTS = [
  { value: '2', label: 'Interactive games' },
  { value: '19', label: 'Quiz questions across 3 levels' },
  { value: '7', label: 'Budget categories tracked' },
  { value: '24/7', label: 'FinBot answers, even offline' },
];

const Home = () => {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(55% 65% at 12% 8%, rgba(37, 99, 235, 0.45), transparent 62%), radial-gradient(45% 55% at 88% 18%, rgba(124, 58, 237, 0.4), transparent 62%), radial-gradient(40% 50% at 60% 100%, rgba(6, 182, 212, 0.18), transparent 70%)',
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)',
            backgroundSize: '56px 56px',
            maskImage: 'radial-gradient(70% 70% at 50% 40%, black, transparent)',
            WebkitMaskImage: 'radial-gradient(70% 70% at 50% 40%, black, transparent)',
          }}
          aria-hidden="true"
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:px-8 lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-blue-100 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              AI-powered financial literacy
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Master your money,
              <span className="block bg-gradient-to-r from-sky-300 via-blue-200 to-violet-300 bg-clip-text text-transparent">
                one conversation at a time.
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              FinChatAdvisor combines an AI money coach, a budgeting dashboard and learning games so
              you can build financial confidence by doing, not just reading.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/chat" className="inline-flex">
                <Button variant="white" size="lg" className="w-full sm:w-auto">
                  Start chatting
                  <MessageCircle className="h-5 w-5" aria-hidden="true" />
                </Button>
              </Link>
              <Link to="/games" className="inline-flex">
                <Button
                  size="lg"
                  className="w-full border border-white/25 bg-white/5 text-white hover:bg-white/10 sm:w-auto"
                >
                  Play a game
                  <Gamepad2 className="h-5 w-5" aria-hidden="true" />
                </Button>
              </Link>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-300">
              {['No sign-up needed', 'Free to use', 'Works offline'].map((item) => (
                <li key={item} className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </motion.div>

          {/* Decorative product preview */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="relative hidden lg:block"
            aria-hidden="true"
          >
            <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-5 shadow-2xl backdrop-blur-xl">
              <div className="rounded-2xl bg-white p-5 text-slate-900 shadow-lg">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-violet-600">
                    <Sparkles className="h-4 w-4 text-white" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold">FinBot</p>
                    <p className="text-xs text-slate-500">Your AI financial guide</p>
                  </div>
                </div>
                <div className="mt-4 space-y-2.5 text-sm">
                  <div className="ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-md bg-blue-600 px-3.5 py-2 text-white">
                    How do I start budgeting on $3,000 a month?
                  </div>
                  <div className="max-w-[90%] rounded-2xl rounded-bl-md bg-slate-100 px-3.5 py-2.5 text-slate-700">
                    Try the 50/30/20 rule:{' '}
                    <span className="font-semibold text-slate-900">$1,500</span> needs,{' '}
                    <span className="font-semibold text-slate-900">$900</span> wants and{' '}
                    <span className="font-semibold text-slate-900">$600</span> to savings.
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3">
                {[
                  { label: 'Income', value: '$5,000', tone: 'text-white' },
                  { label: 'Spent', value: '$3,285', tone: 'text-amber-300' },
                  { label: 'Saved', value: '34%', tone: 'text-emerald-300' },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-white/10 bg-white/[0.07] p-3.5"
                  >
                    <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                      {item.label}
                    </p>
                    <p className={`tabular mt-1 text-lg font-bold ${item.tone}`}>{item.value}</p>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.07] p-4">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span className="font-medium text-white">Budget health</span>
                  <span className="tabular font-semibold text-emerald-300">85 / 100</span>
                </div>
                <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full w-[85%] rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400" />
                </div>
                <div className="mt-3 flex items-end gap-1.5">
                  {[38, 52, 44, 66, 58, 78, 72, 90].map((height, index) => (
                    <div
                      key={index}
                      className="flex-1 rounded-t-md bg-gradient-to-t from-blue-500/70 to-violet-400/80"
                      style={{ height: `${height * 0.5}px` }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Facts strip */}
      <section className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-4 lg:px-8">
          {FACTS.map((fact) => (
            <div key={fact.label} className="text-center sm:text-left">
              <p className="tabular text-2xl font-bold text-slate-900 sm:text-3xl">{fact.value}</p>
              <p className="mt-1 text-sm text-slate-500">{fact.label}</p>
            </div>
          ))}
        </div>
      </section>

      <Page>
        {/* Features */}
        <section aria-labelledby="features-heading">
          <div className="mb-8 max-w-2xl">
            <p className="eyebrow mb-1.5">Everything in one place</p>
            <h2 id="features-heading" className="text-2xl font-bold text-slate-900 sm:text-3xl">
              Four tools that build money confidence
            </h2>
            <p className="mt-2 text-slate-600">
              Learn a concept, apply it to your own numbers, then test what you remember. Each part
              works on its own and gets stronger together.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
            {FEATURES.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: index * 0.06 }}
              >
                <Link to={feature.link} className="card card-hover group flex h-full flex-col p-6">
                  <span
                    className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl ${feature.iconClass}`}
                  >
                    <feature.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="text-lg font-semibold text-slate-900">{feature.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
                    {feature.description}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 group-hover:text-blue-700">
                    {feature.cta}
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              </motion.div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="mt-16" aria-labelledby="steps-heading">
          <div className="card overflow-hidden">
            <div className="grid gap-10 p-8 lg:grid-cols-[0.9fr_1.1fr] lg:p-10">
              <div>
                <p className="eyebrow mb-1.5">How it works</p>
                <h2 id="steps-heading" className="text-2xl font-bold text-slate-900 sm:text-3xl">
                  Learn it. Track it. Practise it.
                </h2>
                <p className="mt-3 text-slate-600">
                  Financial literacy sticks when you use it. FinChatAdvisor gives you a safe place
                  to try decisions before they involve real money.
                </p>
                <div className="mt-6 flex flex-wrap gap-2">
                  <span className="badge bg-emerald-50 text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    No bank login required
                  </span>
                  <span className="badge bg-blue-50 text-blue-700">
                    <Brain className="h-3.5 w-3.5" aria-hidden="true" />
                    Built for beginners
                  </span>
                </div>
              </div>
              <ol className="space-y-4">
                {STEPS.map((step, index) => (
                  <li key={step.title} className="flex gap-4 rounded-2xl bg-slate-50 p-4">
                    <span className="tabular flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-sm font-bold text-white">
                      {index + 1}
                    </span>
                    <div>
                      <h3 className="font-semibold text-slate-900">{step.title}</h3>
                      <p className="mt-0.5 text-sm text-slate-600">{step.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="mt-16">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-blue-700 to-violet-700 px-6 py-12 text-center text-white shadow-glow sm:px-12">
            <div
              className="pointer-events-none absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 20% 20%, white 0, transparent 35%), radial-gradient(circle at 80% 80%, white 0, transparent 30%)',
              }}
              aria-hidden="true"
            />
            <div className="relative">
              <TrendingUp className="mx-auto mb-4 h-10 w-10 text-sky-200" aria-hidden="true" />
              <h2 className="text-2xl font-bold sm:text-3xl">
                Ready to take control of your money?
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-blue-100">
                Start with a question, a budget or a quick game. It takes less than two minutes to
                begin.
              </p>
              <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                <Link to="/chat" className="inline-flex">
                  <Button variant="white" size="lg" className="w-full sm:w-auto">
                    Ask FinBot a question
                    <ArrowRight className="h-5 w-5" aria-hidden="true" />
                  </Button>
                </Link>
                <Link to="/dashboard" className="inline-flex">
                  <Button
                    size="lg"
                    className="w-full border border-white/30 bg-white/10 text-white hover:bg-white/20 sm:w-auto"
                  >
                    Build my budget
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </Page>
    </div>
  );
};

export default Home;
