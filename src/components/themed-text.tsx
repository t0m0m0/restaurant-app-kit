import { Text, type TextProps } from 'react-native';

import { type, type TypeVariant } from '@/theme';

/** 文字はこのコンポーネントで出す。画面では fontSize を直接書かない */
export function ThemedText({
  variant = 'body',
  style,
  ...props
}: TextProps & { variant?: TypeVariant }) {
  return <Text style={[type[variant], style]} {...props} />;
}
