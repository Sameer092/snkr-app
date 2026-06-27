import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

export interface IconProps {
  name: IoniconsName;
  size?: number;
  color?: string;
}

export const Icon = ({ name, size = 24, color }: IconProps) => {
  const { theme } = useTheme();
  return <Ionicons name={name} size={size} color={color ?? theme.colors.text} />;
};
