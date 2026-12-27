import React from 'react';
import { View, Text, StyleSheet, ScrollView, Platform } from 'react-native';
import { colors, Card } from '../components/ui';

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
      'For as long as your account exists. You can remove everything at any time with the Delete account option on the home screen, which erases your profile, budget, expenses, goals, scores and all active sign-in sessions straight away.',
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
      'Sign out whenever you like, or delete your account permanently from the account card on the home screen.',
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
      'If this policy changes we will update the date at the top of this screen and, for significant changes, let you know inside the app.',
    ],
  },
];

const PrivacyScreen = () => (
  <ScrollView
    style={styles.container}
    contentContainerStyle={styles.content}
    // Keyboard users need to be able to scroll the policy with the keyboard.
    {...(Platform.OS === 'web' ? { tabIndex: 0 } : {})}
  >
    <Text style={styles.updated}>Last updated 27 December 2026</Text>
    <Text style={styles.intro}>
      This screen explains exactly what FinChatAdvisor stores and what you can do about it.
    </Text>

    {SECTIONS.map((section) => (
      <Card key={section.title} style={styles.card}>
        <Text style={styles.title}>{section.title}</Text>
        {section.body.map((paragraph) => (
          <Text key={paragraph} style={styles.paragraph}>
            {paragraph}
          </Text>
        ))}
      </Card>
    ))}

    <Card style={styles.card}>
      <Text style={styles.title}>Contact</Text>
      <Text style={styles.paragraph}>
        Questions about this policy, or a request to delete your data, go to
        privacy@finchatadvisor.app.
      </Text>
    </Card>

    <Text style={styles.disclaimer}>
      FinChatAdvisor provides educational information about personal finance. It is not a licensed
      financial adviser and does not give personalised investment advice.
    </Text>
  </ScrollView>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 40 },
  updated: { fontSize: 12, color: colors.muted, marginBottom: 6 },
  intro: { fontSize: 14, color: colors.slate, lineHeight: 21, marginBottom: 16 },
  card: { marginBottom: 12 },
  title: { fontSize: 16, fontWeight: '800', color: colors.ink, marginBottom: 8 },
  paragraph: { fontSize: 13, color: colors.slate, lineHeight: 20, marginBottom: 8 },
  disclaimer: { fontSize: 12, color: colors.muted, lineHeight: 18, marginTop: 4 },
});

export default PrivacyScreen;
