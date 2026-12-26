import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { reportClientError } from '../lib/reportError';
import { colors, PrimaryButton } from './ui';

/** Catches render errors so one bad screen never blanks the whole app. */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Unhandled UI error:', error, info);
    reportClientError(error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <View style={styles.container}>
        <Text style={styles.title}>Something went wrong</Text>
        <Text style={styles.description}>
          An unexpected error interrupted this screen. Reloading usually fixes it.
        </Text>
        <PrimaryButton
          title="Reload app"
          onPress={() => this.setState({ hasError: false })}
          style={styles.button}
        />
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    backgroundColor: colors.background,
  },
  title: { fontSize: 21, fontWeight: '800', color: colors.ink, marginBottom: 8 },
  description: {
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  button: { minWidth: 160 },
});

export default ErrorBoundary;
