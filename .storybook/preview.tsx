// すべてのストーリーに、アプリと同じテーマと色の変数を当てる(app/_layout.tsx と同じもの)
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { Preview } from '@storybook/react-native-web-vite';
import { View } from 'react-native';
import { PaperProvider } from 'react-native-paper';

import { WebColorStyle, paperTheme, spacing, useColors } from '@/theme';

function Surface({ edgeToEdge, children }: { edgeToEdge: boolean; children: React.ReactNode }) {
  const colors = useColors();
  return (
    <View style={{ backgroundColor: colors.background, padding: edgeToEdge ? 0 : spacing.md }}>
      {children}
    </View>
  );
}

const preview: Preview = {
  // アイコンの書体を先に読み込む。読み込む前はアイコンが空で描かれ、アクセシビリティの検査が見落とすことがある
  beforeAll: async () => {
    await MaterialCommunityIcons.loadFont();
  },
  tags: ['autodocs'],
  decorators: [
    (Story, { parameters }) => (
      <PaperProvider theme={paperTheme}>
        <WebColorStyle />
        <Surface edgeToEdge={parameters.edgeToEdge === true}>
          <Story />
        </Surface>
      </PaperProvider>
    ),
  ],
  parameters: {
    // 余白は Surface が付ける。画面の端まで広がる部品(検索結果のヘッダーなど)は edgeToEdge: true で余白をなくす
    layout: 'fullscreen',
    // アクセシビリティの指摘があれば、ストーリーのテストを失敗させる
    a11y: { test: 'error' },
  },
};

export default preview;
