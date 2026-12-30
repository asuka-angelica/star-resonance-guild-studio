import { CanvasElement, GuildInfo, ImageElement, SsEventInfo, TextElement } from '../types/editor';
import { createThemeOrnament } from './designThemes';
import { ThemeLayoutContext } from './themeLayouts';

// These compositions use individual form fields so the subject of each notice
// can take the lead without duplicating the same values in an info card.
export function composeInvitation(
  photo: ImageElement, layers: CanvasElement[], context: ThemeLayoutContext,
  guild: GuildInfo, ss: SsEventInfo, makeText: (props: Partial<TextElement>) => TextElement
): boolean {
  const { theme, free, event, ink, edge, uid } = context;
  const id = theme.id;
  if (!['night-hour', 'voice-pair', 'step-line', 'fabric-invite', 'open-doorway'].includes(id)) return false;
  const [paper] = theme.colors;
  const image = (x: number, y: number, width: number, height: number, label: string) => {
    Object.assign(photo, { x, y, width, height, label, placeholderLabel: label,
      borderWidth: 0, shadowEnabled: false, filterIntensity: id === 'fabric-invite' ? 0 : 28 });
  };
  const mark = (x: number, y: number, size: number) =>
    layers.push(createThemeOrnament(theme, x, y, size));
  const block = (x: number, y: number, width: number, height: number, color: string, rotation = 0) =>
    layers.push({ ...createThemeOrnament(theme, x, y, width), height, shapeKind: 'rect',
      fillColor: color, rotation, strokeWidth: 0, label: id === 'fabric-invite' ? '色見本' : '飾り罫' });
  const fields = {
    name: event ? [ss.eventTitle, '{{eventTitle}}'] : [guild.guildName, '{{guildName}}'],
    time: event ? [ss.eventDate, '{{eventDate}}'] : [guild.activeHours, '{{activeHours}}'],
    style: event ? [ss.dressCode, '{{dressCode}}'] : [guild.playstyle, '{{playstyle}}'],
    voice: [guild.vcPolicy, '{{vcPolicy}}'],
    place: event ? [ss.location, '{{location}}'] : [guild.contact, '{{contact}}'],
    code: event ? [ss.channel, '{{channel}}'] : ['ID  ' + guild.guildId, 'ID  {{guildId}}'],
    kind: [event ? 'SS集会' : 'ギルド募集'],
    question: [event ? 'どんな服で行く？' : '通話はどうする？'],
  };
  const field = (key: keyof typeof fields, x: number, y: number, width: number, height: number,
    fontSize: number, options: Partial<TextElement> = {}) => {
    const [text, textTemplate] = fields[key];
    layers.push(makeText({ x, y, width, height, text, textTemplate, label: textTemplate ?? text,
      fontSize, fontFamily: key === 'name' ? theme.font : 'Zen Kaku Gothic New',
      color: ink, fitToBox: true, shadowEnabled: false, innerStrokeEnabled: false,
      letterSpacing: 0, lineHeight: 1.14, align: 'left', ...options }));
  };
  const center = { align: 'center' } as const;
  const light = { color: '#ffffff' };
  if (free) {
    switch (id) {
      case 'night-hour':
        image(0, 0, 1080, 1080, '夜の一枚');
        mark(864, 864, 180);
        break;
      case 'voice-pair':
        image(26, 120, 1028, 840, 'ふたりの表情');
        photo.borderRadius = 210;
        mark(64, 20, 178);
        mark(838, 870, 178);
        break;
      case 'step-line':
        image(0, 100, 1080, 880, '動きのある一枚');
        block(-60, 20, 1200, 160, paper, -8);
        block(-60, 900, 1200, 160, paper, -8);
        mark(856, 900, 158);
        break;
      case 'fabric-invite':
        image(0, 0, 850, 1080, '衣装の色');
        break;
      case 'open-doorway':
        image(114, 58, 966, 1022, '扉の先の風景');
        block(54, 120, 5, 896, ink);
        mark(16, 620, 92);
        break;
    }
  } else if (id === 'night-hour') {
    image(0, event ? 535 : 454, 1080, event ? 760 : 574, '夜に集う仲間');
    field('name', 46, 30, 816, 132, 62, light);
    field('kind', 48, 160, 580, 75, 44);
    mark(873, 48, 150);
    field('time', 40, 245, 1000, event ? 270 : 190, 166, { fontFamily: 'Montserrat', fontWeight: 800 });
    const y = event ? 1320 : 1040;
    field('style', 44, y, 990, event ? 175 : 94, 49);
    field('place', 44, y + (event ? 188 : 98), 990, event ? 184 : 100, 52, light);
    field('code', 44, y + (event ? 395 : 202), 990, event ? 162 : 94, 55, { align: 'right' });
  } else if (id === 'voice-pair') {
    image(0, event ? 560 : 357, 1080, event ? 789 : 739, '会話するふたり');
    photo.borderRadius = 160;
    const bubble = { ...center, plateEnabled: true, plateRadius: 90, plateBorderWidth: 0,
      plateOpacity: 1, plateColor: '#fffdf5', platePaddingX: 46 };
    field('name', 38, 8, 1004, 138, 58, center);
    if (event) field('time', 46, 153, 988, 173, 78, center);
    const y = event ? 357 : 159;
    field('question', 25, y, 590, 144, 56, bubble);
    field(event ? 'style' : 'voice', 335, y + 148, 720, 196, 58, { ...bubble, ...light, plateColor: ink });
    mark(124, y + 148, 122);
    const bottom = event ? 1370 : 1105;
    field('kind', 30, bottom, 375, 91, 50);
    field('code', 390, bottom, 655, event ? 193 : 91, 50, { align: 'right' });
    field('place', 32, bottom + (event ? 218 : 94), 1016, event ? 257 : 135, 54, center);
  } else if (id === 'step-line') {
    const y = event ? 560 : 344;
    image(0, y, 1080, event ? 818 : 642, '横並びのポーズ');
    block(-50, y - 82, 1180, 150, paper, -7);
    block(-50, y + (event ? 748 : 572), 1180, 155, paper, -7);
    const tilt = { rotation: -7, ...center };
    field('name', 44, event ? 253 : 146, 984, event ? 250 : 158, 110, tilt);
    field('kind', 30, event ? 40 : 12, 352, 102, 55, tilt);
    mark(933, 12, 95);
    field('time', 44, event ? 1394 : 1008, 988, event ? 185 : 121, 82, tilt);
    field('place', 34, event ? 1642 : 1182, 1012, event ? 124 : 84, 48, center);
    field('code', 34, event ? 1770 : 1263, 1012, event ? 124 : 77, 46, center);
    if (event) field('style', 373, 18, 540, 149, 46, center);
  } else if (id === 'fabric-invite') {
    image(0, 0, 566, event ? 1460 : 1075, 'お手本コーデ');
    field('name', 599, 54, 452, event ? 385 : 240, 74);
    field('kind', 602, event ? 452 : 300, 440, 96, 54);
    field('style', 598, event ? 807 : 595, 450, event ? 276 : 202, 59);
    field('time', 598, event ? 1096 : 808, 450, event ? 342 : 248, 54);
    field('place', 28, event ? 1490 : 1090, 1024, event ? 192 : 136, 54);
    field('code', 28, event ? 1696 : 1232, 1024, event ? 183 : 99, 53, { align: 'right' });
  } else {
    image(168, event ? 418 : 275, 912, event ? 1502 : 1075, '見学先の風景');
    block(128, 280, 5, event ? 1590 : 1020, ink);
    field('name', 35, 22, 1008, event ? 208 : 134, 74);
    field('time', 42, event ? 232 : 154, 994, event ? 172 : 116, 61);
    field('kind', 14, event ? 524 : 354, 103, 480, 55, { ...center, writingMode: 'vertical' });
    mark(71, event ? 1080 : 851, 116);
    const plate = { ...center, plateEnabled: true, plateColor: edge, plateOpacity: 0.86,
      plateBorderWidth: 0, plateRadius: 0 };
    if (event) field('style', 205, 1390, 844, 144, 49, plate);
    field('place', 205, event ? 1550 : 1030, 844, event ? 166 : 143, 55, plate);
    field('code', 205, event ? 1730 : 1186, 844, 135, 53, plate);
  }
  if (id === 'fabric-invite') {
    ['#402d60', '#906ea9', '#d4bce2'].forEach((fillColor, i) => {
      const x = free ? 880 : 594 + 149 * i;
      const y = free ? 248 + 200 * i : event ? 601 : 411;
      layers.push({ ...createThemeOrnament(theme, x, y, 157), fillColor, label: '色見本 ' + (i + 1) });
    });
  }
  return true;
}
