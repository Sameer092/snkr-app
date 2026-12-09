import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { connect } from 'react-redux';
import colors from '@colors';

function Loader(props) {
  const { visible } = props;
  if (!visible) return null;
  return (
    <View style={styles.overlay} pointerEvents="auto">
      <View style={styles.box}>
        <ActivityIndicator size="large" color={colors.white} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
  },
  box: {
    backgroundColor: 'rgba(0,0,0,0.85)',
    padding: 24,
    borderRadius: 16,
  },
});

let connectState = (state) => ({
  visible: state.Loader?.loader?.get('visible') ?? false,
});

let enhancer = connect(connectState);

export default enhancer(Loader);
