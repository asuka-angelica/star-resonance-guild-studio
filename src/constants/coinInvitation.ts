// The offline renderer and the editor share the same print coordinates.
function photo(y: number, width: number, height: number, cropZoom = 1, cropX = 0, cropY = 0) {
  return { x: 0, y, width, height, cropZoom, cropX, cropY };
}

export const invitations = {
  coin: {
    name: '金貨の招待状', ratio: '1:1', width: 1080, height: 1080, paper: '#290e21',
    photos: [photo(160, 1080, 608)],
    frame: 'guild-coin-frame', gradient: 'from-rose-950 via-red-900 to-amber-300',
    description: '舞台のアーチで集合写真を囲み、金貨の中に体験案内を入れる募集状。',
  },
  cover: {
    name: '次の一枚は、君も一緒に。', ratio: '4:5', width: 1080, height: 1350, paper: '#39102a',
    photos: [photo(0, 1080, 675, 2.03, 1.13, 0.54), photo(675, 1080, 675, 1.84, -1.04, 0.31)],
    frame: 'guild-cover-frame', gradient: 'from-rose-600 via-pink-300 to-rose-950',
    description: '同じ集合写真を上下に入れて、左側と右側を大きく見せる雑誌表紙。別々の写真も使えます。',
  },
  seat: {
    name: 'となり、空いてます。', ratio: '16:9', width: 1920, height: 1080, paper: '#faf8ef',
    photos: [photo(0, 1456, 819)],
    frame: 'guild-seat-frame', gradient: 'from-teal-900 via-stone-50 to-orange-300',
    description: '集合写真の右に空席を見立てた余白を残し、縦書きの一言で誘う駅貼りポスター。',
  },
} as const;
export type InvitationStyle = keyof typeof invitations;
export interface InvitationCopy {
  guildName: string;
  guildId: string;
  memberCount: string;
  vcPolicy: string;
  playstyle: string;
  message: string;
  trial: string;
}

export function invitationLines(copy: InvitationCopy, style: InvitationStyle) {
  const cream = '#fff5de';
  const gold = '#ffda8f';
  const serif = 'Yu Mincho';
  const sans = 'Yu Gothic';
  function line(label: string, text: string, cx: number, cy: number, width: number,
    size: number, color: string, font = sans, tracking = 0, token?: string, rotation = 0, vertical = false) {
    return { label, text, cx, cy, width, size, color, font, tracking, token, rotation, vertical };
  }
  if (style === 'cover') {
    const white = '#fffaf0';
    const pink = '#ff94b9';
    return [
      line('ギルド名', copy.guildName, 315, 102, 598, 136, white, serif, -4, '{{guildName}}'),
      line('募集見出し', 'ギルドメンバー募集中', 831, 64, 464, 37, white, sans, 2),
      line('ギルドID', 'ID ' + copy.guildId, 877, 141, 331, 69, pink, 'Georgia', 1, 'ID {{guildId}}'),
      line('誘い文句・前', '次の一枚は、', 327, 589, 634, 99, white, serif, -3, undefined, -7),
      line('誘い文句・後', '君も一緒に。', 708, 695, 726, 119, pink, serif, -4, undefined, -7),
      line('体験案内', copy.trial, 148, 772, 228, 50, '#51122f', sans, 1, undefined, -7),
      line('キャッチコピー', copy.message, 326, 1190, 618, 42, white, sans, 0, '{{message}}'),
      line('活動内容', copy.playstyle, 337, 1263, 630, 36, white, sans, 0, '{{playstyle}}'),
      line('人数', copy.memberCount, 857, 1190, 390, 39, pink, sans, 0, '{{memberCount}}'),
      line('通話', copy.vcPolicy, 860, 1263, 402, 33, white, sans, 0, '{{vcPolicy}}'),
    ];
  }
  if (style === 'seat') {
    const ink = '#133934';
    const accent = '#bd422a';
    return [
      line('誘い文句・前', 'となり、', 1763, 261, 141, 110, ink, serif, 3, undefined, 0, true),
      line('誘い文句・後', '空いてます。', 1599, 488, 145, 110, ink, serif, 3, undefined, 0, true),
      line('体験案内', copy.trial, 1758, 665, 186, 42, accent, sans, 1, undefined, 7),
      line('募集見出し', 'ギルドメンバー募集中', 332, 876, 602, 43, accent, sans, 9),
      line('ギルド名', copy.guildName, 331, 978, 615, 124, ink, serif, 6, '{{guildName}}'),
      line('キャッチコピー', copy.message, 1035, 879, 760, 47, ink, serif, 0, '{{message}}'),
      line('活動内容', copy.playstyle, 1035, 949, 767, 37, ink, sans, 0, '{{playstyle}}'),
      line('人数', copy.memberCount, 827, 1014, 342, 35, ink, sans, 0, '{{memberCount}}'),
      line('通話', copy.vcPolicy, 1211, 1014, 415, 34, ink, sans, 0, '{{vcPolicy}}'),
      line('検索方法', 'ギルド検索', 1686, 879, 398, 37, ink, sans, 8),
      line('ギルドID', 'ID ' + copy.guildId, 1686, 976, 405, 94, accent, 'Georgia', 1, 'ID {{guildId}}'),
    ];
  }
  return [
    line('募集見出し', 'ギルドメンバー募集中', 540, 51, 610, 35, cream, sans, 9),
    line('ギルド名', copy.guildName, 540, 123, 574, 102, gold, serif, 9, '{{guildName}}'),
    line('体験案内', copy.trial, 935, 631, 142, 33, '#4d181b', sans),
    line('キャッチコピー', copy.message, 540, 765, 1010, 61, cream, serif, 1, '{{message}}'),
    line('活動内容', copy.playstyle, 540, 836, 988, 34, cream, sans, 1, '{{playstyle}}'),
    line('人数', copy.memberCount, 302, 905, 441, 34, gold, sans, 0, '{{memberCount}}'),
    line('通話', copy.vcPolicy, 780, 905, 453, 34, gold, sans, 0, '{{vcPolicy}}'),
    line('検索方法', 'ギルド検索', 410, 994, 239, 34, cream, sans, 3),
    line('ギルドID', 'ID  ' + copy.guildId, 670, 991, 276, 62, gold, 'Georgia', 2, 'ID  {{guildId}}'),
  ];
}

function drawCoinFrame(c: CanvasRenderingContext2D) {
  const gold = c.createLinearGradient(0, 0, 1080, 0);
  ['#ab6832', '#ffe4a1', '#ce8f45', '#ffefbd', '#ce8f45', '#ffe4a1', '#ab6832']
    .forEach((color, i) => gold.addColorStop(i / 6, color));
  function rule(path: string, width = 1.5) {
    c.lineWidth = width;
    c.strokeStyle = gold;
    c.stroke(new Path2D(path));
  }
  function star(x: number, y: number, r: number) {
    c.save();
    c.translate(x, y);
    c.scale(r, r);
    c.fillStyle = '#ffdf93';
    c.fill(new Path2D('M0 -1 Q.08 -.08 .68 0 Q.08 .08 0 1 Q-.08 .08 -.68 0 Q-.08 -.08 0 -1'));
    c.restore();
  }
  const night = c.createRadialGradient(540, 80, 30, 540, 80, 630);
  night.addColorStop(0, '#652035');
  night.addColorStop(1, '#210e22');
  const arch = 'M0 285 Q80 217 301 197 Q540 171 779 197 Q1000 217 1080 285';
  c.fillStyle = night;
  c.fill(new Path2D(arch + ' V0 H0 Z'));
  rule(arch, 4);
  c.save();
  c.translate(0, -8);
  rule(arch, 1);
  c.restore();

  const fade = c.createLinearGradient(0, 492, 0, 1080);
  fade.addColorStop(0, 'rgba(31,10,26,0)');
  fade.addColorStop(.28, 'rgba(36,10,26,.35)');
  fade.addColorStop(.465, '#290e21');
  fade.addColorStop(.77, '#50182b');
  fade.addColorStop(1, '#240e20');
  c.fillStyle = fade;
  c.fillRect(0, 492, 1080, 588);

  for (const flip of [false, true]) {
    c.save();
    if (flip) { c.translate(1080, 0); c.scale(-1, 1); }
    // Etched fan, curved sprig and registration stars on each side of the title.
    for (let i = 0; i < 16; i++) {
      c.globalAlpha = .15;
      rule('M0 ' + (12 + 15 * i) + ' L241 129', 1);
    }
    c.globalAlpha = 1;
    rule('M51 52 H266 M55 59 H236 M61 169 Q127 208 224 115 Q249 92 279 111', 2);
    rule('M85 177 Q184 159 194 98 M146 164 Q161 136 137 109');
    for (let i = 0; i < 6; i++) {
      c.save();
      c.translate(93 + i * 21, 177 - i * i * 1.9);
      c.rotate(-.21 * i);
      c.fillStyle = gold;
      c.fill(new Path2D('M0 0 Q-4 -17 -23 -20 Q-16 -1 0 0 M4 5 Q14 20 33 12 Q21 1 4 5'));
      c.restore();
    }
    star(273, 52, 10);
    star(239, 129, 27);
    star(264, 155, 8);
    star(102, 112, 13);
    rule('M58 989 H218 M71 997 H203 M106 1005 H185');
    star(230, 989, 13);
    c.restore();
  }
  rule('M94 868 H507 M573 868 H986', 1);
  star(540, 868, 11);
  star(540, 904, 7);
  // Milled edge, inset rim and two stamped stars.
  c.save();
  c.translate(935, 631);
  const coin = c.createLinearGradient(-45, -80, 40, 85);
  ['#fff3c3', '#edaf49', '#ffe19a', '#b66a21'].forEach((color, i) => coin.addColorStop(i / 3, color));
  c.fillStyle = coin;
  c.beginPath();
  c.arc(0, 0, 88, 0, 2 * Math.PI);
  c.fill();
  c.strokeStyle = '#804220';
  c.lineWidth = 2;
  for (const radius of [85, 76, 71]) {
    c.beginPath();
    c.arc(0, 0, radius, 0, 2 * Math.PI);
    c.stroke();
  }
  for (let i = 0; i < 90; i++) {
    c.rotate(Math.PI / 45);
    c.fillStyle = '#9a572b';
    c.fillRect(-1, 78, 2, 5);
  }
  c.fillStyle = '#783d1d';
  c.fill(new Path2D('M0 -55 L5 -43 L18 -39 L5 -35 L0 -23 L-5 -35 L-18 -39 L-5 -43 Z M0 55 L5 43 L18 39 L5 35 L0 23 L-5 35 L-18 39 L-5 43 Z'));
  c.restore();
}

export function drawInvitationFrame(c: CanvasRenderingContext2D, style: InvitationStyle) {
  if (style === 'coin') return drawCoinFrame(c);
  if (style === 'seat') {
    // Two empty chairs drawn in a single ink. The invitation sits in the margin.
    c.strokeStyle = '#bd422a';
    c.lineWidth = 4;
    c.lineCap = 'round';
    c.save();
    c.translate(1758, 665);
    c.rotate(7 * Math.PI / 180);
    c.stroke(new Path2D('M-80 -31 Q-13 -80 81 -38 C146 2 31 62 -65 39 Q-138 15 -70 -38 Q-42 -54 12 -53'));
    c.restore();
    c.strokeStyle = '#153f38';
    c.lineWidth = 2;
    c.stroke(new Path2D('M640 864 V1034 M1456 845 V1034'));
    c.lineWidth = 4;
    for (const x of [1717, 1801]) {
      c.save();
      c.translate(x, 784);
      c.stroke(new Path2D('M-27 23 L-21 -12 L-28 -51 M27 23 L21 -12 L28 -51 M-26 -40 Q0 -46 26 -40 M-22 -11 Q0 -7 22 -11'));
      c.restore();
    }
    return;
  }
  drawCoverShade(c);
  for (const part of coverStamps) {
    const [x, y, w, h] = part.bounds;
    c.save();
    c.translate(x, y);
    drawCoverStamp(c, part.kind, w, h, part.color);
    c.restore();
  }
}

export function drawCoverShade(c: CanvasRenderingContext2D, duo = false) {
  // A soft shadow joins both halves. Keep the eye lines clear.
  const shade = c.createLinearGradient(0, 0, 0, 1350);
  for (const [y, alpha] of [[0, .91], [131, .56], [250, .02], [439, 0], [575, .66], [663, 1],
    [682, 1], [760, duo ? .32 : .68], [872, 0], [duo ? 1080 : 1020, 0], [duo ? 1215 : 1164, .88], [1350, 1]]) {
    shade.addColorStop(y / 1350, 'rgba(43, 8, 30, ' + alpha + ')');
  }
  c.fillStyle = shade;
  c.fillRect(0, 0, 1080, 1350);
  c.strokeStyle = '#ff96b9';
  c.lineWidth = 3;
  c.lineCap = 'round';
  c.stroke(new Path2D(duo ? 'M45 1176 H1034 M659 1190 V1318' : 'M45 1140 H1034 M659 1172 V1297'));
}

export const coverStamps = [
  { kind: 'cover-tape', label: '案内テープ', bounds: [17,714,267,117], color: '#ffe897',
    path: 'M17 746 L284 714 L268 798 L37 831 Z', weight: 0 },
  { kind: 'cover-underline', label: 'IDの下線', bounds: [693,178,330,18], color: '#ff96b9',
    path: 'M697 187 Q831 179 1018 191', weight: 6 },
  { kind: 'cover-swoosh', label: '手描き二重線', bounds: [42,618,458,86], color: '#ff96b9',
    path: 'M47 690 Q219 646 495 623', weight: 6 },
  { kind: 'cover-heart', label: '手描きハート', bounds: [743,479,244,108], color: '#ffe897',
    path: 'M887 581 C807 560 827 494 876 532 C900 463 969 507 887 581 Z M784 556 l-36 -21 M792 525 l-17 -41 M937 572 l45 -24', weight: 5 },
  { kind: 'cover-spark', label: 'きらめき', bounds: [305,727,60,74], color: '#ffe897',
    path: 'M335 727 Q339 761 365 762 Q338 766 335 801 Q331 766 305 762 Q331 759 335 727', weight: 0 },
] as const;

export function drawCoverStamp(c: CanvasRenderingContext2D, kind: string, w: number, h: number, color: string) {
  const part = coverStamps.find(p => p.kind === kind);
  if (!part) return false;
  const [x, y, width, height] = part.bounds;
  c.save();
  c.scale(w / width, h / height);
  c.translate(-x, -y);
  c.fillStyle = c.strokeStyle = color;
  c.lineCap = 'round';
  if (part.weight) {
    c.lineWidth = part.weight;
    c.stroke(new Path2D(part.path));
    if (kind === 'cover-swoosh') {
      c.lineWidth = 3;
      c.stroke(new Path2D('M79 699 Q262 650 464 640'));
    }
  } else {
    c.fill(new Path2D(part.path));
  }
  c.restore();
  return true;
}
