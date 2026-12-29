import React, { useEffect, useState } from 'react';
import { BookmarkCheck, BookmarkPlus, Camera, Check, Palette, PlusCircle, Search, Users } from 'lucide-react';
import { SS_EVENT_NOTES, STAR_RESONANCE_ACTIVITIES } from '../constants/badges';
import { INFO_CARD_THEME_PRESETS, InfoCardThemePreset } from '../constants/infoCardThemes';
import { DESIGN_THEMES } from '../constants/designThemes';
import { useEditorStore } from '../store/useEditorStore';
import { loadMyGuildPreset, saveMyGuildPreset } from '../storage/projectDb';
import { DEFAULT_SS_EVENT_INFO, InfoCardElement } from '../types/editor';
import { createBaseText } from '../constants/templates';

export const GuildInfoForm: React.FC = () => {
  const { project, updateGuildInfo, updateSsEventInfo, updateElement, addElement } = useEditorStore();
  const [formMode, setFormMode] = useState<'guild' | 'ss-event'>(
    project?.purpose === 'ss-event' ? 'ss-event' : 'guild'
  );
  const [hasPreset, setHasPreset] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [cardThemeTab, setCardThemeTab] = useState<'all' | 'classic' | 'theme'>('all');
  const [cardThemeSearch, setCardThemeSearch] = useState('');
  const designThemeIds = new Set(DESIGN_THEMES.map((t) => t.id));
  const themeQuery = cardThemeSearch.trim().toLowerCase();
  const visibleCardThemes = INFO_CARD_THEME_PRESETS.filter((p) => {
    const matchesTab =
      cardThemeTab === 'all'
        ? true
        : cardThemeTab === 'theme'
          ? designThemeIds.has(p.id)
          : !designThemeIds.has(p.id);
    if (!matchesTab) return false;
    if (!themeQuery) return true;
    return `${p.name} ${p.vibe} ${p.description}`.toLowerCase().includes(themeQuery);
  });

  useEffect(() => {
    loadMyGuildPreset().then((p) => setHasPreset(Boolean(p)));
  }, []);

  useEffect(() => {
    if (project?.purpose === 'ss-event') setFormMode('ss-event');
  }, [project?.id, project?.purpose]);

  if (!project) return null;
  const info = project.guildInfo;
  const ssInfo = project.ssEventInfo ?? DEFAULT_SS_EVENT_INFO;

  const notify = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 2600);
  };

  const toggleActivity = (act: string) => {
    const exists = info.activities.includes(act);
    const next = exists ? info.activities.filter((a) => a !== act) : [...info.activities, act];
    updateGuildInfo({ activities: next }, false);
  };

  const toggleSsNote = (note: string) => {
    const exists = ssInfo.notes.includes(note);
    const next = exists ? ssInfo.notes.filter((n) => n !== note) : [...ssInfo.notes, note];
    updateSsEventInfo({ notes: next }, false);
  };

  const handleSaveMyGuild = async () => {
    await saveMyGuildPreset(info);
    setHasPreset(true);
    notify('マイギルド情報として記憶しました！次回から1クリックで入力できます');
  };

  const handleLoadMyGuild = async () => {
    const preset = await loadMyGuildPreset();
    if (!preset) return;
    updateGuildInfo(preset, true);
    notify('記憶していたギルド情報を反映しました');
  };

  const existingCard = project.elements.find((e) => e.type === 'infocard') as
    | InfoCardElement
    | undefined;

  const handleSelectCardDesign = (preset: InfoCardThemePreset) => {
    if (existingCard) {
      updateElement(
        existingCard.id,
        {
          ...preset.patch,
          cardMode: formMode,
        },
        true
      );
      notify(`デザインを「${preset.name}」に変更しました`);
    } else {
      addElement({
        id: `card_${Math.random().toString(36).slice(2, 9)}`,
        type: 'infocard',
        label: formMode === 'ss-event' ? 'SS集会 開催概要カード' : '募集要項カード',
        x: Math.round(project.width * 0.5 - 420),
        y: Math.round(project.height * 0.5 - 320),
        width: 840,
        height: 680,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        title: formMode === 'ss-event' ? 'SS撮影会 開催のご案内' : 'GUILD PROFILE & RECRUIT',
        cardMode: formMode,
        syncWithGuildInfo: true,
        showActivities: true,
        showMessage: true,
        customRows: [],
        fontSize: 26,
        ...preset.patch,
      });
    }
  };

  const handleAddCard = () => {
    const defaultPreset =
      formMode === 'ss-event' ? INFO_CARD_THEME_PRESETS[0] : INFO_CARD_THEME_PRESETS[2];
    addElement({
      id: `card_${Math.random().toString(36).slice(2, 9)}`,
      type: 'infocard',
      label: formMode === 'ss-event' ? 'SS集会 開催概要カード' : '募集要項カード',
      x: Math.round(project.width * 0.5 - 420),
      y: Math.round(project.height * 0.5 - 320),
      width: 840,
      height: 680,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      title: formMode === 'ss-event' ? 'SS撮影会 開催のご案内' : 'ギルド募集要項',
      cardMode: formMode,
      syncWithGuildInfo: true,
      showActivities: true,
      showMessage: true,
      customRows: [],
      fontSize: 26,
      ...defaultPreset.patch,
    });
  };

  return (
    <div className="space-y-4">
      {/* モード切替：ギルド募集 ⇄ SS集会 */}
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setFormMode('guild')}
          className={`inline-flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-extrabold transition ${
            formMode === 'guild'
              ? 'bg-white text-blue-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          ギルド募集
        </button>
        <button
          type="button"
          onClick={() => setFormMode('ss-event')}
          className={`inline-flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-extrabold transition ${
            formMode === 'ss-event'
              ? 'bg-white text-pink-600 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Camera className="h-3.5 w-3.5" />
          SS集会・撮影会
        </button>
      </div>

      {/* ワンクリック カードデザイン切替（分類＋検索＋スクロール枠でコンパクト表示） */}
      <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-2.5">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
          <Palette className="h-3.5 w-3.5 text-blue-600" />
          <span>要項カードのデザイン（{INFO_CARD_THEME_PRESETS.length}種類・透過対応）</span>
        </div>
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-200/70 p-0.5 text-[10px] font-bold">
          {(
            [
              { id: 'all', label: `すべて(${INFO_CARD_THEME_PRESETS.length})` },
              { id: 'classic', label: '定番・透過(9)' },
              { id: 'theme', label: `テーマ別(${DESIGN_THEMES.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setCardThemeTab(t.id)}
              className={`whitespace-nowrap rounded-md py-1 transition ${
                cardThemeTab === t.id ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={cardThemeSearch}
            onChange={(e) => setCardThemeSearch(e.target.value)}
            placeholder="デザイン名・雰囲気でさがす"
            aria-label="要項カードデザインを検索"
            className="w-full rounded-lg border border-slate-200 bg-white py-1 pl-7 pr-2 text-[11px] text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
          />
        </div>
        <div className="max-h-[216px] overflow-y-auto pr-1">
          <div className="grid grid-cols-2 gap-1.5">
            {visibleCardThemes.map((preset) => {
              const isActive = existingCard?.theme === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectCardDesign(preset)}
                  className={`flex flex-col rounded-lg border p-2 text-left transition ${
                    isActive
                      ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-500'
                      : 'border-slate-200 bg-white hover:border-blue-400'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full border border-slate-300"
                      style={{
                        background: `linear-gradient(135deg, ${preset.swatchBg} 50%, ${preset.swatchAccent} 50%)`,
                      }}
                    />
                    <span className="truncate text-[10px] font-extrabold text-slate-500">
                      {preset.vibe}
                    </span>
                  </div>
                  <span className="mt-0.5 truncate text-[11px] font-extrabold text-slate-800">
                    {preset.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* カードの色を自由にカスタマイズ（常時表示） */}
        {existingCard && (
          <div className="mt-2 border-t border-slate-200 pt-2">
            <p className="mb-1.5 text-[11px] font-extrabold text-slate-700">
              色を自由にカスタマイズ（どの型でも変更OK）
            </p>
            <div className="grid grid-cols-4 gap-1.5">
              <label className="text-center text-[10px] font-bold text-slate-600">
                背景
                <input
                  type="color"
                  value={existingCard.bgColor}
                  onChange={(e) => updateElement(existingCard.id, { bgColor: e.target.value }, false)}
                  className="mt-0.5 h-7 w-full cursor-pointer rounded border border-slate-300"
                />
              </label>
              <label className="text-center text-[10px] font-bold text-slate-600">
                文字
                <input
                  type="color"
                  value={existingCard.textColor}
                  onChange={(e) => updateElement(existingCard.id, { textColor: e.target.value }, false)}
                  className="mt-0.5 h-7 w-full cursor-pointer rounded border border-slate-300"
                />
              </label>
              <label className="text-center text-[10px] font-bold text-slate-600">
                飾り色
                <input
                  type="color"
                  value={existingCard.accentColor}
                  onChange={(e) =>
                    updateElement(existingCard.id, { accentColor: e.target.value }, false)
                  }
                  className="mt-0.5 h-7 w-full cursor-pointer rounded border border-slate-300"
                />
              </label>
              <label className="text-center text-[10px] font-bold text-slate-600">
                枠線
                <input
                  type="color"
                  value={existingCard.borderColor}
                  onChange={(e) =>
                    updateElement(existingCard.id, { borderColor: e.target.value }, false)
                  }
                  className="mt-0.5 h-7 w-full cursor-pointer rounded border border-slate-300"
                />
              </label>
            </div>
            <div className="mt-2 space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-600">
                <span>箱の透け具合（背景の濃さ）</span>
                <span className="tabular-nums">{Math.round(existingCard.bgOpacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(existingCard.bgOpacity * 100)}
                onChange={(e) =>
                  updateElement(existingCard.id, { bgOpacity: Number(e.target.value) / 100 }, false)
                }
                className="w-full"
              />
              <div className="grid grid-cols-4 gap-1">
                {[
                  { label: 'くっきり', val: 0.92 },
                  { label: '半透明', val: 0.55 },
                  { label: '透過', val: 0.32 },
                  { label: '透明0%', val: 0 },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => updateElement(existingCard.id, { bgOpacity: opt.val }, true)}
                    className={`rounded border py-1 text-[10px] font-bold transition ${
                      Math.abs(existingCard.bgOpacity - opt.val) < 0.08
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {feedback && (
        <div className="flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
          <Check className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {!existingCard && (
        <button
          onClick={handleAddCard}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-indigo-700"
        >
          <PlusCircle className="h-4 w-4" />
          {formMode === 'ss-event'
            ? 'SS集会 開催概要カードをキャンバスに追加'
            : '募集要項カードをキャンバスに追加'}
        </button>
      )}

      {formMode === 'guild' ? (
        <div className="space-y-3">
          {/* マイギルド記憶・読込 */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleSaveMyGuild}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-blue-300 bg-white px-2.5 py-2 text-xs font-bold text-blue-700 hover:bg-blue-50"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              マイギルド情報を記憶
            </button>
            {hasPreset && (
              <button
                onClick={handleLoadMyGuild}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-2.5 py-2 text-xs font-bold text-white hover:bg-blue-700"
              >
                <BookmarkCheck className="h-3.5 w-3.5" />
                マイギルド情報を流し込む
              </button>
            )}
          </div>

          <Field
            label="ギルド名"
            value={info.guildName}
            onChange={(v) => updateGuildInfo({ guildName: v })}
          />
          <div className="grid grid-cols-2 gap-2">
            <Field
              label="ギルドID"
              value={info.guildId}
              onChange={(v) => updateGuildInfo({ guildId: v })}
              placeholder="例: 1234567"
            />
            <Field
              label="ギルドLv"
              value={info.guildLevel}
              onChange={(v) => updateGuildInfo({ guildLevel: v })}
              placeholder="例: Lv.5"
            />
          </div>
          <Field
            label="人数・募集枠"
            value={info.memberCount}
            onChange={(v) => updateGuildInfo({ memberCount: v })}
            placeholder="例: 18名 / 若干名募集"
          />
          <Field
            label="主な活動時間帯"
            value={info.activeHours}
            onChange={(v) => updateGuildInfo({ activeHours: v })}
            placeholder="例: 21:00〜24:00"
          />
          <Field
            label="雰囲気・方針"
            value={info.playstyle}
            onChange={(v) => updateGuildInfo({ playstyle: v })}
            placeholder="例: まったり・リアル優先"
          />
          <Field
            label="VC（ボイスチャット）"
            value={info.vcPolicy}
            onChange={(v) => updateGuildInfo({ vcPolicy: v })}
            placeholder="例: なし / 聞き専OK"
          />
          <Field
            label="ノルマ・ルール"
            value={info.quota}
            onChange={(v) => updateGuildInfo({ quota: v })}
            placeholder="例: なし（挨拶自由）"
          />
          <Field
            label="応募方法・連絡先"
            value={info.contact}
            onChange={(v) => updateGuildInfo({ contact: v })}
            placeholder="例: XのDM / ゲーム内申請"
          />

          <div>
            <span className="mb-1.5 block text-xs font-bold text-slate-700">
              主なギルド活動（タップでON/OFF）
            </span>
            <div className="flex flex-wrap gap-1.5">
              {STAR_RESONANCE_ACTIVITIES.map((act) => {
                const active = info.activities.includes(act);
                return (
                  <button
                    key={act}
                    type="button"
                    onClick={() => toggleActivity(act)}
                    className={`rounded-full px-2.5 py-1 text-xs font-bold transition ${
                      active
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'border border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {active ? '✓ ' : '+ '}
                    {act}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-bold text-slate-700">ひとこと・PR文</span>
            <textarea
              rows={3}
              value={info.message}
              onChange={(e) => updateGuildInfo({ message: e.target.value }, false)}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
            />
          </label>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="rounded-xl border border-pink-100 bg-pink-50/70 p-2.5 text-[11px] leading-relaxed text-pink-900">
            スタレゾの<strong>SS集会・撮影会告知</strong>に必要な「日時・場所・指定Ch・ドレスコード・タイムテーブル」をまとめて入力できます。
          </div>

          <Field
            label="SS集会・撮影会タイトル"
            value={ssInfo.eventTitle}
            onChange={(v) => updateSsEventInfo({ eventTitle: v })}
            placeholder="例: 星降るアステルリーズ撮影会"
          />
          <Field
            label="開催日時"
            value={ssInfo.eventDate}
            onChange={(v) => updateSsEventInfo({ eventDate: v })}
            placeholder="例: 12月28日（日）21:00〜23:00"
          />
          <Field
            label="集合場所・スポット"
            value={ssInfo.location}
            onChange={(v) => updateSsEventInfo({ location: v })}
            placeholder="例: 新生アステルリーズ 中央広場前"
          />
          <Field
            label="指定チャンネル（Ch）"
            value={ssInfo.channel}
            onChange={(v) => updateSsEventInfo({ channel: v })}
            placeholder="例: Ch.3（※満員時はCh.4）"
          />
          <Field
            label="ドレスコード・テーマ"
            value={ssInfo.dressCode}
            onChange={(v) => updateSsEventInfo({ dressCode: v })}
            placeholder="例: 自由 / 和装 / 冬コーデ"
          />

          <label className="block">
            <span className="mb-1 block text-xs font-bold text-slate-700">タイムスケジュール</span>
            <textarea
              rows={4}
              value={ssInfo.schedule}
              onChange={(e) => updateSsEventInfo({ schedule: e.target.value }, false)}
              placeholder={'21:00 開場・集合\n21:30 集合写真①\n22:00 フリー撮影'}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-pink-500 focus:outline-none"
            />
          </label>

          <Field
            label="指定ハッシュタグ"
            value={ssInfo.hashtag}
            onChange={(v) => updateSsEventInfo({ hashtag: v })}
            placeholder="例: #スタレゾSS部 #〇〇集会"
          />
          <Field
            label="主催・連絡先"
            value={ssInfo.host}
            onChange={(v) => updateSsEventInfo({ host: v })}
            placeholder="例: 主催：〇〇（@your_id）"
          />

          <div>
            <span className="mb-1.5 block text-xs font-bold text-slate-700">
              注意事項・AI生成マナー（タップでON/OFF）
            </span>
            <div className="flex flex-wrap gap-1.5">
              {SS_EVENT_NOTES.map((note) => {
                const active = ssInfo.notes.includes(note);
                const isAiNote = note.includes('AI') || note.includes('転載');
                return (
                  <button
                    key={note}
                    type="button"
                    onClick={() => toggleSsNote(note)}
                    className={`rounded-full px-2.5 py-1 text-xs font-bold transition ${
                      active
                        ? isAiNote
                          ? 'bg-rose-600 text-white shadow-xs'
                          : 'bg-pink-600 text-white shadow-xs'
                        : isAiNote
                          ? 'border border-rose-300 bg-rose-50/70 text-rose-700 hover:bg-rose-100'
                          : 'border border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {active ? '✓ ' : '+ '}
                    {note}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 grid gap-1.5">
              <button
                type="button"
                onClick={() =>
                  addElement(
                    createBaseText({
                      label: '透過AI禁止透かし（画像上）',
                      text: 'NO AI ｜ イベントSSの生成AI利用・AI学習禁止',
                      x: Math.round(project.width / 2 - 360),
                      y: Math.max(40, project.height - 120),
                      width: 720,
                      height: 52,
                      opacity: 0.74,
                      fontFamily: 'Zen Kaku Gothic New',
                      fontSize: 22,
                      fontWeight: 700,
                      color: '#ffffff',
                      innerStrokeEnabled: false,
                      shadowEnabled: false,
                      plateEnabled: true,
                      plateColor: '#0f172a',
                      plateOpacity: 0.42,
                      plateBorderColor: '#ffffff',
                      plateBorderWidth: 1,
                      plateRadius: 999,
                      platePaddingX: 18,
                      platePaddingY: 6,
                    })
                  )
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-extrabold text-slate-800 hover:border-rose-400 hover:bg-rose-50/50"
              >
                ＋ 透過「NO AI / イベントSSのAI利用禁止」を画像の上に重ねる
              </button>
              <button
                type="button"
                onClick={() =>
                  addElement({
                    id: `bdg_${Math.random().toString(36).slice(2, 9)}`,
                    type: 'badge',
                    label: 'AI利用禁止バッジ',
                    x: Math.round(project.width / 2 - 200),
                    y: Math.max(40, project.height - 190),
                    width: 400,
                    height: 62,
                    rotation: 0,
                    opacity: 0.92,
                    visible: true,
                    locked: false,
                    text: '🚫 イベントSSのAI利用禁止',
                    shape: 'pill',
                    bgColor: '#b91c1c',
                    textColor: '#ffffff',
                    borderColor: '#fecaca',
                    borderWidth: 2,
                    fontFamily: 'Zen Kaku Gothic New',
                    fontSize: 24,
                  })
                }
                className="w-full rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-2 text-xs font-extrabold text-rose-700 hover:bg-rose-100"
              >
                ＋ 目立つ赤バッジ「🚫 イベントSSのAI利用禁止」を貼る
              </button>
            </div>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-bold text-slate-700">ひとこと・案内文</span>
            <textarea
              rows={3}
              value={ssInfo.message}
              onChange={(e) => updateSsEventInfo({ message: e.target.value }, false)}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-pink-500 focus:outline-none"
            />
          </label>
        </div>
      )}
    </div>
  );
};

const Field: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}> = ({ label, value, onChange, placeholder }) => (
  <label className="block">
    <span className="mb-1 block text-xs font-bold text-slate-700">{label}</span>
    <input
      type="text"
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
    />
  </label>
);
