// キーワードグループの入力欄。作成画面と編集画面で使う。
// 何を除外するかはユーザーが決める。アプリ側で単語の候補やおすすめは出さない
import { useState } from 'react';
import { AccessibilityInfo, Pressable, View } from 'react-native';

import { Button } from '@/components/button';
import { ChoiceRow, Section, ToggleRow } from '@/components/grouped-list';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import {
  KEYWORD_FIELDS,
  normalizeText,
  type KeywordField,
  type KeywordGroupRule,
} from '@/lib/exclusion';
import { minTouchSize, spacing, useColors } from '@/theme';

import { FIELD_LABELS } from './format';

/** 「、」「,」、改行で区切って複数の単語をまとめて足せるようにする */
function splitWords(input: string): string[] {
  return input
    .split(/[、,，\n]/)
    .map((w) => w.trim())
    .filter((w) => normalizeText(w) !== '');
}

function WordRow({ word, onRemove }: { word: string; onRemove: () => void }) {
  const colors = useColors();
  return (
    <View
      style={{
        minHeight: minTouchSize,
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        paddingLeft: spacing.md,
        columnGap: spacing.sm,
      }}
    >
      <ThemedText style={{ flexGrow: 1, flexShrink: 1, paddingVertical: spacing.sm }}>
        {word}
      </ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`「${word}」を削除`}
        onPress={onRemove}
        style={({ pressed }) => ({
          minHeight: minTouchSize,
          justifyContent: 'center',
          paddingHorizontal: spacing.md,
          marginLeft: 'auto',
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <ThemedText style={{ color: colors.error }}>削除</ThemedText>
      </Pressable>
    </View>
  );
}

export function KeywordGroupForm({
  value,
  onChange,
  nameError,
}: {
  value: KeywordGroupRule;
  onChange: (rule: KeywordGroupRule) => void;
  nameError?: string | null;
}) {
  const colors = useColors();
  const [input, setInput] = useState('');
  const [wordMessage, setWordMessage] = useState<string | null>(null);

  function addWords() {
    const words = splitWords(input);
    if (words.length === 0) {
      setWordMessage('除外したい単語を入力してください');
      AccessibilityInfo.announceForAccessibility('除外したい単語を入力してください');
      return;
    }
    const known = new Set(value.words.map(normalizeText));
    const added: string[] = [];
    for (const w of words) {
      const key = normalizeText(w);
      if (known.has(key)) continue;
      known.add(key);
      added.push(w);
    }
    setInput('');
    const message =
      added.length === 0
        ? 'どの単語もすでに追加しています'
        : `${added.map((w) => `「${w}」`).join('')}を追加しました`;
    setWordMessage(added.length === 0 ? message : null);
    AccessibilityInfo.announceForAccessibility(message);
    if (added.length > 0) onChange({ ...value, words: [...value.words, ...added] });
  }

  function toggleField(field: KeywordField) {
    const fields = value.fields.includes(field)
      ? value.fields.filter((f) => f !== field)
      : KEYWORD_FIELDS.filter((f) => f === field || value.fields.includes(f));
    onChange({ ...value, fields });
  }

  return (
    <View style={{ gap: spacing.lg }}>
      <View style={{ gap: spacing.sm }}>
        <TextField
          label="グループの名前"
          placeholder="例: 行かないジャンル"
          value={value.name}
          onChangeText={(name) => onChange({ ...value, name })}
          returnKeyType="done"
        />
        {nameError ? (
          <ThemedText selectable style={{ color: colors.error, paddingHorizontal: spacing.md }}>
            {nameError}
          </ThemedText>
        ) : null}
      </View>

      <Section
        title={`単語(${value.words.length})`}
        footer="選んだ項目に、どれか1つでも含む店を外します。"
      >
        {value.words.length === 0 ? (
          <View style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.sm + spacing.xs }}>
            <ThemedText variant="subhead">まだありません</ThemedText>
          </View>
        ) : null}
        {value.words.map((word) => (
          <WordRow
            key={word}
            word={word}
            onRemove={() => {
              onChange({ ...value, words: value.words.filter((w) => w !== word) });
              AccessibilityInfo.announceForAccessibility(`「${word}」を削除しました`);
            }}
          />
        ))}
      </Section>
      <View style={{ gap: spacing.sm }}>
        <TextField
          label="足す単語(「、」で区切ると複数を一度に足せます)"
          placeholder="例: もつ鍋、ホルモン"
          value={input}
          onChangeText={(t) => {
            setInput(t);
            if (wordMessage) setWordMessage(null);
          }}
          // 空のまま確定キーを押したときは、キーボードを閉じるだけにする
          onSubmitEditing={() => (splitWords(input).length === 0 ? undefined : addWords())}
          returnKeyType="done"
          submitBehavior="blurAndSubmit"
        />
        {wordMessage ? (
          <ThemedText selectable style={{ color: colors.error, paddingHorizontal: spacing.md }}>
            {wordMessage}
          </ThemedText>
        ) : null}
        <Button title="単語を追加" variant="secondary" onPress={addWords} />
      </View>

      <Section
        title="判定する項目"
        footer={
          value.fields.length === 0
            ? '項目を1つも選んでいないので、このグループでは何も外しません。'
            : 'チェックした項目だけを見ます。'
        }
      >
        {KEYWORD_FIELDS.map((field) => (
          <ChoiceRow
            key={field}
            role="checkbox"
            label={FIELD_LABELS[field]}
            selected={value.fields.includes(field)}
            onPress={() => toggleField(field)}
          />
        ))}
      </Section>

      <Section>
        <ToggleRow
          label="このグループを使う"
          value={value.enabled}
          onValueChange={(enabled) => onChange({ ...value, enabled })}
        />
      </Section>
    </View>
  );
}
