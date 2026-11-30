import { Text, type TextProps } from 'react-native';

import { textColor, type, useColors, type TypeVariant } from '@/theme';

/** 文字はこのコンポーネントで出す。画面では fontSize を直接書かない */
export function ThemedText({
  variant = 'body',
  style,
  ...props
}: TextProps & { variant?: TypeVariant }) {
  const colors = useColors();
  return <Text style={[type[variant], { color: colors[textColor[variant]] }, style]} {...props} />;
}
