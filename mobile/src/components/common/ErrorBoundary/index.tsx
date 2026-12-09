import React from 'react';
import { View, StyleSheet } from 'react-native';
import colors from '@colors';
import EmptyState from '../EmptyState';

// Catches a crash while rendering any screen, so the user sees a way forward instead of a
// blank or frozen app.
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    if (__DEV__) console.error(error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <View style={styles.container}>
        <EmptyState
          icon="warning-outline"
          title="Something went wrong"
          description="The screen could not be shown. Please try again."
          actionLabel="Try again"
          onAction={() => this.setState({ failed: false })}
        />
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
  },
});

export default ErrorBoundary;
