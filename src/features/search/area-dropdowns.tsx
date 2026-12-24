import { useRef, useState, type ComponentRef } from 'react';
import {
  Keyboard,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from 'react-native';

import { Button } from '@/components/button';
import { FieldButton, FieldRow } from '@/components/field-row';
import { Icon } from '@/components/icon';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import type { Area, AreaLevel } from '@/lib/api-types';
import { minTouchSize, radius, spacing, useColors } from '@/theme';

import { errorMessage } from './api';
import { useSearchConditions } from './conditions';
import { useAreas } from './queries';

const WHOLE_MIDDLE_AREA: Area = { code: '', name: '指定しない（中エリア全体）' };
const AREA_LABELS: Record<AreaLevel, string> = {
  large: '大エリア',
  middle: '中エリア',
  small: '小エリア',
};

/** エリアの段階選択(大エリア → 中エリア → 小エリア)。「今回の条件」の、場所の行の下に並べる */
export function AreaDropdowns() {
  const { largeArea, middleArea, smallArea, setLargeArea, setMiddleArea, setSmallArea } =
    useSearchConditions();
  const [openLevel, setOpenLevel] = useState<AreaLevel>();

  function toggle(level: AreaLevel) {
    setOpenLevel((current) => (current === level ? undefined : level));
  }

  return (
    <>
      <AreaDropdown
        level="large"
        selected={largeArea}
        placeholder="選んでください"
        expanded={openLevel === 'large'}
        onToggle={() => toggle('large')}
        onSelect={(area) => {
          setLargeArea(area);
          setOpenLevel(undefined);
        }}
      />
      <AreaDropdown
        level="middle"
        parentCode={largeArea?.code}
        selected={middleArea}
        placeholder={largeArea ? '選んでください' : '先に大エリアを選ぶ'}
        expanded={openLevel === 'middle'}
        onToggle={() => toggle('middle')}
        onSelect={(area) => {
          setMiddleArea(area);
          setOpenLevel(undefined);
        }}
      />
      <AreaDropdown
        level="small"
        parentCode={middleArea?.code}
        selected={smallArea}
        placeholder={middleArea ? '指定しない(任意)' : '先に中エリアを選ぶ'}
        expanded={openLevel === 'small'}
        onToggle={() => toggle('small')}
        onSelect={(area) => {
          setSmallArea(area.code ? area : undefined);
          setOpenLevel(undefined);
        }}
      />
    </>
  );
}

function AreaDropdown({
  level,
  parentCode,
  selected,
  placeholder,
  expanded,
  onToggle,
  onSelect,
}: {
  level: AreaLevel;
  parentCode?: string;
  selected?: Area;
  placeholder: string;
  expanded: boolean;
  onToggle: () => void;
  onSelect: (area: Area) => void;
}) {
  const trigger = useRef<ComponentRef<typeof View>>(null);
  const label = AREA_LABELS[level];

  return (
    <View>
      <FieldRow label={label}>
        <FieldButton
          ref={trigger}
          label={level === 'small' ? `${label}(任意)` : label}
          value={selected?.name}
          placeholder={placeholder}
          disabled={level !== 'large' && parentCode === undefined}
          expanded={expanded}
          onPress={onToggle}
        />
      </FieldRow>
      {expanded ? (
        <AreaOptions
          level={level}
          parentCode={parentCode}
          selectedCode={selected?.code ?? (level === 'small' ? '' : undefined)}
          onSelect={(area) => {
            Keyboard.dismiss();
            if (process.env.EXPO_OS === 'web') trigger.current?.focus();
            onSelect(area);
          }}
        />
      ) : null}
    </View>
  );
}

function AreaOptions({
  level,
  parentCode,
  selectedCode,
  onSelect,
}: {
  level: AreaLevel;
  parentCode?: string;
  selectedCode?: string;
  onSelect: (area: Area) => void;
}) {
  const { data, error, isPending, isFetching, refetch } = useAreas(level, parentCode);
  const [filter, setFilter] = useState('');
  const list = useRef<ScrollViewInstance>(null);
  const colors = useColors();
  const { height, fontScale } = useWindowDimensions();
  // 広い画面では左の細い段に入るので、画面ではなく置かれた場所の幅で列の数を決める
  const [width, setWidth] = useState(0);
  // 一覧は画面の高さの半分まで広げ、幅に余裕があれば2列で並べる(一度に多く見せる)
  const listHeight = Math.max(minTouchSize * 4, Math.round(height * 0.5));
  const columns = width / fontScale >= 300 ? 2 : 1;
  const filterLabel = `${AREA_LABELS[level]}名で絞り込む`;
  const query = filter.normalize('NFKC').trim().toLowerCase();
  const areas = data?.areas ?? [];
  const matching = areas.filter((area) => area.name.normalize('NFKC').toLowerCase().includes(query));
  const allowReset = level === 'small' && query === '' && (data || selectedCode);
  const options = allowReset ? [WHOLE_MIDDLE_AREA, ...matching] : matching;
  const message = data
    ? areas.length === 0
      ? '選べるエリアがありません'
      : options.length === 0
        ? '一致するエリアがありません'
        : undefined
    : isPending
      ? 'エリアを読み込んでいます'
      : 'エリアを読み込めませんでした';

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        backgroundColor: colors.background,
        borderColor: colors.outline,
        borderWidth: 1,
        borderRadius: radius.md,
        borderCurve: 'continuous',
        overflow: 'hidden',
        gap: spacing.xs,
        paddingVertical: spacing.sm,
        marginTop: spacing.xs,
      }}
    >
      {areas.length > 0 ? (
        <View style={{ paddingHorizontal: spacing.sm }}>
          <TextField
            label={filterLabel}
            hideLabel
            placeholder={filterLabel}
            value={filter}
            onChangeText={(text) => {
              setFilter(text);
              list.current?.scrollTo({ y: 0, animated: false });
            }}
            autoCorrect={false}
            autoCapitalize="none"
          />
        </View>
      ) : null}
      {message ? (
        <ThemedText accessibilityLiveRegion="polite" style={{ paddingHorizontal: spacing.md }}>
          {message}
        </ThemedText>
      ) : null}
      {!data && error ? (
        <View style={{ paddingHorizontal: spacing.md, gap: spacing.xs }}>
          <ThemedText variant="subhead">{errorMessage(error)}</ThemedText>
          <Button
            title="再読み込み"
            variant="secondary"
            loading={isFetching}
            onPress={() => refetch()}
          />
        </View>
      ) : null}
      {options.length > 0 ? (
        <ScrollView
          ref={list}
          nestedScrollEnabled
          keyboardShouldPersistTaps="handled"
          style={{ maxHeight: listHeight }}
          contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap' }}
        >
          {options.map((area) => {
            const selected = area.code === selectedCode;
            return (
              <Pressable
                key={area.code}
                accessibilityRole="button"
                accessibilityLabel={selected ? `${area.name}、選択中` : area.name}
                onPress={() => onSelect(area)}
                style={({ pressed }) => ({
                  width: columns === 2 && area.code !== '' ? '50%' : '100%',
                  minHeight: minTouchSize,
                  paddingHorizontal: spacing.sm + spacing.xs,
                  paddingVertical: spacing.sm,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.sm,
                  backgroundColor: pressed ? colors.placeholder : colors.background,
                })}
              >
                <ThemedText style={{ flex: 1 }}>{area.name}</ThemedText>
                {selected ? <Icon name="check" color={colors.tint} /> : null}
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );
}
