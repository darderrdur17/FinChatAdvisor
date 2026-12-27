import React from 'react';
import { Link } from 'react-router-dom';
import { Page, PageHeader, Card } from '../components/ui';

const SECTIONS = [
  {
    title: 'What we collect',
    body: [
      'Account details: your name, your email address, and a salted hash of your password. Your password is never stored in a readable form.',
      'App data: budgets, expense entries, savings goals, game and quiz scores, and the questions you ask FinBot so the assistant can answer using your own numbers and keep the conversation in context.',
      'A random anonymous identifier generated on first launch. It lets a signed-out session keep its own data separate and contains no personal information.',
    ],
  },
  {
    title: 'Why we collect it',
    body: [
      'Only to provide the features you asked for: to keep your budget and goals across devices, to give you answers based on your own figures, and to save your game progress.',
    ],
  },
  {
    title: 'What we do not do',
    body: [
      'We do not sell, rent or trade your personal data.',
      'We do not use your data for advertising or profiling.',
      'We do not ask for information about your health, biometrics, religion or political views.',
    ],
  },
  {
    title: 'How long we keep it',
    body: [
      'For as long as your account exists. You can remove everything at any time with the Delete account option in the app, which erases your profile, budget, expenses, goals, scores and all active sign-in sessions straight away.',
    ],
  },
  {
    title: 'Who can see it',
    body: [
      'Nobody outside the app, except the hosting provider that stores our database on our behalf and is not permitted to use it for its own purposes.',
    ],
  },
  {
    title: 'Your choices',
    body: [
      'Sign out whenever you like, or delete your account permanently from the account panel in the sidebar.',
      'You can ask for a copy of the data we hold about you by emailing privacy@finchatadvisor.app.',
    ],
  },
  {
    title: 'Children',
    body: [
      'FinChatAdvisor is a learning tool intended for adults aged 16 and over. We do not knowingly collect data from children.',
    ],
  },
  {
    title: 'Changes to this policy',
    body: [
      'If this policy changes we will update the date at the top of this page and, for significant changes, let you know inside the app.',
    ],
  },
];

const Privacy = () => (
  <Page>
    <PageHeader
      eyebrow="Legal"
      title="Privacy policy"
      description="Last updated 27 December 2026. This page explains exactly what FinChatAdvisor stores and what you can do about it."
    />

    <div className="mx-auto max-w-3xl space-y-4">
      {SECTIONS.map((section) => (
        <Card key={section.title} className="p-6">
          <h2 className="text-base font-bold text-slate-900">{section.title}</h2>
          <ul className="mt-3 space-y-2">
            {section.body.map((paragraph) => (
              <li key={paragraph} className="text-sm leading-relaxed text-slate-600">
                {paragraph}
              </li>
            ))}
          </ul>
        </Card>
      ))}

      <Card className="p-6">
        <h2 className="text-base font-bold text-slate-900">Contact</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Questions about this policy, or a request to delete your data, go to
          privacy@finchatadvisor.app.
        </p>
      </Card>

      <p className="px-1 text-xs leading-relaxed text-slate-500">
        FinChatAdvisor provides educational information about personal finance. It is not a licensed
        financial adviser and does not give personalised investment advice. Read the{' '}
        <Link to="/chat" className="font-semibold text-blue-700 underline underline-offset-2">
          FinBot guide
        </Link>{' '}
        for plain-language explanations of the topics covered in the app.
      </p>
    </div>
  </Page>
);

export default Privacy;
