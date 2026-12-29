// Draws the figures inside the texts: diagrams assembled as the collages of the covers are, from
// the cutouts in `brand/cutouts`, one file per language in src/assets/posts.
//   node brand/figures.ts
import path from 'node:path';
import process from 'node:process';
import sharp from 'sharp';
import {
  ACCENT,
  PALETTE,
  element,
  image,
  render,
  title,
  type Node,
  type Picture,
} from '../src/lib/drawing.ts';
import type { Tone } from '../src/lib/art.ts';
import type { Locale } from '../src/lib/locale.ts';
import { ui } from '../src/lib/ui.ts';
import { screen } from './screen.ts';
import { sheet } from './torn.ts';

const ROOT = path.join(import.meta.dirname, '..');
const LOCALES: Locale[] = ['en', 'pt-BR'];
// A column of text is about 700px wide and a phone 350px, so nothing here is set below 48px.
const WIDTH = 1740;
const HALF = WIDTH / 2;
const NOTE = 50;

type Words = Record<Locale, string>;
type Box = { width: number; height: number };

const both = (text: string): Words => ({ en: text, 'pt-BR': text });

const picture = (data: Buffer, { width, height }: Box): Picture => ({
  src: `data:image/png;base64,${data.toString('base64')}`,
  width,
  height,
});

async function cutout(name: string, box: Box): Promise<Picture> {
  const { data, info } = await sharp(path.join(ROOT, 'brand', 'cutouts', `${name}.webp`))
    .resize({ ...box, fit: 'inside' })
    .png()
    .toBuffer({ resolveWithObject: true });
  return picture(data, info);
}

const at = (place: Record<string, number>, children: Node[]): Node =>
  element('div', { display: 'flex', flexDirection: 'column', position: 'absolute', ...place }, [
    ...children,
  ]);

const note = (text: string, color: string, style: Record<string, unknown> = {}): Node =>
  element(
    'div',
    {
      display: 'flex',
      fontFamily: 'IBM Plex Sans',
      fontWeight: 600,
      fontSize: NOTE,
      lineHeight: 1.16,
      color,
      ...style,
    },
    text,
  );

// A title without its full stop: in a figure only the heading carries the orange one.
const label = (text: string, size: number, color: string): Node =>
  element(
    'div',
    {
      display: 'flex',
      flexWrap: 'wrap',
      columnGap: size * 0.2,
      fontFamily: 'Fraunces',
      fontWeight: 900,
      fontSize: size,
      letterSpacing: size * -0.04,
      lineHeight: 0.94,
      color,
    },
    text.split(' ').map((word) => element('span', {}, word)),
  );

const canvas = (box: Box, tone: Tone, children: Node[]): Node =>
  element(
    'div',
    {
      display: 'flex',
      position: 'relative',
      overflow: 'hidden',
      backgroundColor: PALETTE[tone].background,
      ...box,
    },
    children,
  );

const shape = (box: Box, body: string): Picture => {
  const size = `width="${String(box.width)}" height="${String(box.height)}"`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" ${size}>${body}</svg>`;
  return {
    src: `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`,
    ...box,
  };
};

const BADGE = 124;

// The arrow between two posters, over the seam. `turn` is in degrees, from pointing right.
function arrow(centerX: number, centerY: number, turn: number): Node {
  const body = [
    `<circle cx="62" cy="62" r="57" fill="#000" stroke="#f5f5f7" stroke-width="9"/>`,
    `<path d="M34 62H88M64 37L89 62L64 87" transform="rotate(${String(turn)} 62 62)"`,
    ` fill="none" stroke="#f5f5f7" stroke-width="11"/>`,
  ].join('');
  return image(shape({ width: BADGE, height: BADGE }, body), {
    position: 'absolute',
    left: centerX - BADGE / 2,
    top: centerY - BADGE / 2,
  });
}

type Step = { name: Words; note: Words; art: string; scale?: number; high?: true };
type Flow = { sides: readonly [Words, Words]; path: readonly (readonly [0 | 1, number])[] };

const TILE: Box = { width: HALF, height: 830 };
const HEAD = 250;

// One step of a flow: its number, its object, its name and a line about it.
async function tile(step: Step, count: number, column: 0 | 1, top: number, locale: Locale) {
  const { background, ink, muted } = PALETTE[column === 0 ? 'light' : 'dark'];
  const scale = step.scale ?? 1;
  const art = await cutout(step.art, {
    width: Math.round(600 * scale),
    height: Math.round(440 * scale),
  });
  return element(
    'div',
    {
      display: 'flex',
      position: 'absolute',
      left: column * HALF,
      top,
      borderTop: `6px solid ${column === 0 ? '#000000' : '#f5f5f7'}`,
      backgroundColor: background,
      ...TILE,
    },
    [
      at({ left: 56, top: 40 }, [label(String(count), 120, ink)]),
      image(art, {
        position: 'absolute',
        left: (TILE.width - art.width) / 2 + 40,
        top: (step.high ? 226 : 280) - art.height / 2,
      }),
      at({ left: 56, bottom: 54, width: TILE.width - 110 }, [
        label(step.name[locale], 96, ink),
        note(step.note[locale], muted, { marginTop: 20 }),
      ]),
    ],
  );
}

// Steps as a wall of posters: whose turn it is decides the side and the tone, and the arrows
// follow the numbers.
async function flow(steps: readonly Step[], { sides, path: way }: Flow, locale: Locale) {
  const height = HEAD + TILE.height * (Math.max(...way.map(([, line]) => line)) + 1);
  const tones = ['light', 'dark'] as const;
  const heads = sides.map((side, column) =>
    element(
      'div',
      {
        display: 'flex',
        alignItems: 'center',
        position: 'absolute',
        left: column * HALF,
        top: 0,
        width: HALF,
        height: HEAD,
        padding: '34px 0 0 56px',
        backgroundColor: PALETTE[tones[column === 0 ? 0 : 1]].background,
      },
      title(side[locale], 126, PALETTE[tones[column === 0 ? 0 : 1]].ink),
    ),
  );
  const tiles = await Promise.all(
    steps.map((step, index) => {
      const [column, line] = way[index] ?? [0, 0];
      return tile(step, index + 1, column, HEAD + line * TILE.height, locale);
    }),
  );
  const arrows = way.slice(1).map(([column, line], index) => {
    const [before, above] = way[index] ?? [0, 0];
    const seam = HEAD + line * TILE.height;
    if (before === column) return arrow((column + 1) * HALF - 96, seam, 90);
    if (line === above) return arrow(HALF, seam + 280, column === 1 ? 0 : 180);
    return arrow(HALF, seam, column === 1 ? 45 : 135);
  });
  return {
    height,
    tree: canvas({ width: WIDTH, height }, 'light', [...heads, ...tiles, ...arrows]),
  };
}

const HARNESS: readonly Step[] = [
  {
    name: { en: 'agent implements', 'pt-BR': 'agente implementa' },
    note: { en: 'no commit yet', 'pt-BR': 'e deixa sem commit' },
    art: 'keyboard',
  },
  {
    name: both('scripts/check'),
    note: { en: 'guardrails, tests, build', 'pt-BR': 'guardrails, testes, build' },
    art: 'caliper',
  },
  {
    name: both('/review'),
    note: { en: 'another agent, run by hand', 'pt-BR': 'outro agente, acionado à mão' },
    art: 'magnifier',
  },
  {
    name: both('/ship'),
    note: { en: 'check again, draft PR', 'pt-BR': 'check de novo, PR em draft' },
    art: 'parcel',
  },
  {
    name: both('CI'),
    note: { en: 'same check, on every PR', 'pt-BR': 'o mesmo check, em todo PR' },
    art: 'turnstile',
  },
  {
    name: { en: 'human review', 'pt-BR': 'revisão humana' },
    note: { en: 'before production', 'pt-BR': 'antes de ir para produção' },
    art: 'hand-glasses',
  },
];

const PLANNING: readonly Step[] = [
  {
    name: { en: 'the problem', 'pt-BR': 'o problema' },
    note: { en: 'i read what needs to be done', 'pt-BR': 'leio o que precisa ser feito' },
    art: 'knot',
  },
  {
    name: { en: 'the plan', 'pt-BR': 'o plano' },
    note: { en: 'with the rejected alternatives', 'pt-BR': 'com as alternativas descartadas' },
    art: 'blueprint',
  },
  {
    name: { en: 'reading the plan', 'pt-BR': 'leitura do plano' },
    note: { en: 'i read the proposal', 'pt-BR': 'leio a proposta' },
    art: 'glasses',
  },
  {
    name: { en: 'adversarial review', 'pt-BR': 'revisão adversarial' },
    note: {
      en: 'another agent challenges it, and corrections go back to the plan',
      'pt-BR': 'outro agente questiona, e as correções voltam ao plano',
    },
    art: 'glove',
    scale: 0.88,
    high: true,
  },
  {
    name: { en: 'approval', 'pt-BR': 'aprovação' },
    note: { en: 'i read it again and decide', 'pt-BR': 'leio de novo e decido' },
    art: 'stamp',
  },
  {
    name: { en: 'implementation', 'pt-BR': 'implementação' },
    note: { en: 'the agent takes care of it', 'pt-BR': 'fica com o agente' },
    art: 'hammer',
  },
  {
    name: { en: 'adversarial review', 'pt-BR': 'revisão adversarial' },
    note: { en: 'this time, of the code', 'pt-BR': 'desta vez, sobre o código' },
    art: 'gloves',
    scale: 0.92,
    high: true,
  },
  {
    name: { en: 'final read', 'pt-BR': 'leitura final' },
    note: { en: 'i read the code and open the PR', 'pt-BR': 'leio o código e abro o PR' },
    art: 'loupe',
  },
];

// One tool per role, and the one that says it is done in orange.
const ROLES: Record<Locale, readonly string[]> = {
  en: [
    'plans',
    'writes the code',
    'creates the tests',
    'runs the checks',
    'reviews the result',
    "says it's done",
  ],
  'pt-BR': [
    'planeja',
    'escreve o código',
    'cria os testes',
    'roda os checks',
    'revisa o resultado',
    'diz que terminou',
  ],
};

async function everyRole(locale: Locale) {
  const height = 1650;
  const { ink } = PALETTE.dark;
  const knife = await cutout('knife', { width: 1330, height: 1000 });
  const left = (WIDTH - knife.width) / 2;
  const top = 500;
  const columns = [90, 660, 1230];
  const roles = ROLES[locale].map((role, index) => {
    const upper = index < 3;
    const place = { left: columns[index % 3] ?? 0, width: 440 };
    return at(
      upper ? { ...place, bottom: height - top + 24 } : { ...place, top: top + knife.height + 24 },
      [label(role, 80, index === 5 ? ACCENT : ink)],
    );
  });
  const heading = { en: 'one agent, every role', 'pt-BR': 'um agente, todos os papéis' }[locale];
  const tree = canvas({ width: WIDTH, height }, 'dark', [
    at({ left: 56, top: 66 }, [title(heading, 124, ink)]),
    image(knife, { position: 'absolute', left, top }),
    ...roles,
  ]);
  return { height, tree };
}

const LEVELS: readonly { name: Words; note: Words }[] = [
  {
    name: { en: 'consequences', 'pt-BR': 'consequências' },
    note: {
      en: 'what it does to the system',
      'pt-BR': 'o que a decisão causa no sistema',
    },
  },
  {
    name: { en: 'decisions', 'pt-BR': 'decisões' },
    note: { en: 'alternatives and trade-offs', 'pt-BR': 'alternativas e trade-offs' },
  },
  {
    name: { en: 'behavior', 'pt-BR': 'comportamento' },
    note: {
      en: 'what the system does, including when it fails',
      'pt-BR': 'o que o sistema faz, inclusive quando falha',
    },
  },
  {
    name: { en: 'implementation', 'pt-BR': 'implementação' },
    note: { en: 'components, hooks, functions', 'pt-BR': 'componentes, hooks, funções' },
  },
];

// The levels as torn sheets, down to the code, and how far each change has to go.
async function understanding(locale: Locale) {
  const first = 640;
  const step = 372;
  const height = first + step * 4;
  const rise = 60;
  const code = await screen(
    { width: WIDTH, height: step + rise },
    { file: 'classify.py', first: 411, type: 30, tilt: -4, x: 930, y: 130 },
  );
  const grounds = ['#ffffff', '#cfcfd4', '#8f8f96', code] as const;
  const sheets = await Promise.all(
    grounds.map(async (ground, index) => {
      const box = { width: WIDTH, height: height - (first + step * index) + rise };
      return image(picture(await sheet(box, ground, () => rise, 31 + index * 40), box), {
        position: 'absolute',
        left: 0,
        top: first + step * index - rise,
      });
    }),
  );
  const names = LEVELS.map((level, index) => {
    const color = index === 3 ? PALETTE.dark.ink : PALETTE.light.ink;
    return at({ left: 56, top: first + step * index + 78, width: 940 }, [
      label(level.name[locale], 104, color),
      note(level.note[locale], color, { marginTop: 16, width: 800 }),
    ]);
  });
  const probe = async (name: string, x: number, color: string, level: number, words: Words) => {
    const bob = await cutout(name, { width: 200, height: 330 });
    const tip = first + step * level + 340;
    const start = 560;
    return [
      element('div', {
        position: 'absolute',
        left: x - 5,
        top: start,
        width: 10,
        height: tip - bob.height - start + 14,
        backgroundColor: color,
      }),
      image(bob, { position: 'absolute', left: x - bob.width / 2, top: tip - bob.height }),
      at({ left: x - 175, top: 400, width: 350 }, [
        note(words[locale], PALETTE.light.ink, { textAlign: 'center', justifyContent: 'center' }),
      ]),
    ];
  };
  const heading = {
    en: 'the depth depends on the change',
    'pt-BR': 'a profundidade depende da mudança',
  }[locale];
  const layout = { en: 'a layout change', 'pt-BR': 'uma mudança de layout' };
  const stock = { en: 'a stock reservation', 'pt-BR': 'uma reserva de estoque' };
  const tree = canvas({ width: WIDTH, height }, 'light', [
    at({ left: 56, top: 66, width: 1460 }, [title(heading, 124, PALETTE.light.ink)]),
    ...sheets,
    ...names,
    ...(await probe('plumb', 1110, '#1d1d1f', 2, layout)),
    ...(await probe('plumb-orange', 1500, ACCENT, 3, stock)),
  ]);
  return { height, tree };
}

// The page shows a photograph of the stock; the checkout has two hands and one box.
async function reservation(locale: Locale) {
  const half = 1240;
  const height = half + 1270;
  const { ink, muted } = PALETTE.light;
  const night = PALETTE.dark;
  const say = (en: string, pt: string) => ({ en, 'pt-BR': pt })[locale];
  const snapshot = await cutout('snapshot', { width: 520, height: 520 });
  const cabinet = await cutout('cabinet', { width: 520, height: 560 });
  const hands = await cutout('hands', { width: WIDTH, height: 700 });
  const handsTop = half + 420;
  const thread = shape(
    { width: 420, height: 60 },
    '<g fill="none" stroke="#000" stroke-width="9"><path d="M420 30H24" stroke-dasharray="22 16"/>' +
      '<path d="M46 5L21 30L46 55"/></g>',
  );
  const tree = canvas({ width: WIDTH, height }, 'light', [
    at({ left: 56, top: 66 }, [
      title(say("showing isn't reserving", 'exibir não é reservar'), 140, ink),
    ]),
    at({ left: 56, top: 262 }, [
      label(say('product page', 'página de produto'), 88, ink),
      note(
        say('shows availability, can use a cache', 'mostra a disponibilidade, pode usar cache'),
        muted,
        { marginTop: 14 },
      ),
    ]),
    image(snapshot, { position: 'absolute', left: 130, top: 460 }),
    image(cabinet, { position: 'absolute', left: 1210, top: 430 }),
    image(thread, { position: 'absolute', left: 690, top: 690 }),
    at({ left: 700, top: 560, width: 420 }, [
      note(say('a copy, a few seconds old', 'cópia de alguns segundos atrás'), ink),
    ]),
    at({ left: 130, top: 1030, width: 700 }, [
      label('cache', 80, ink),
      note(say('the page reads from here', 'a página lê daqui'), muted, { marginTop: 10 }),
    ]),
    at({ left: 1210, top: 1030, width: 480 }, [label(say('database', 'banco de dados'), 80, ink)]),
    element('div', {
      position: 'absolute',
      left: 0,
      top: half,
      width: WIDTH,
      height: height - half,
      backgroundColor: night.background,
    }),
    at({ left: 56, top: half + 76, width: 1640 }, [
      label('checkout', 88, night.ink),
      note(
        say(
          "straight to the database, the source of truth: an atomic update, only if there's stock",
          'direto no banco, a fonte de verdade: atualização atômica, só se houver estoque',
        ),
        night.muted,
        { marginTop: 14, width: 1300 },
      ),
    ]),
    image(hands, { position: 'absolute', left: 0, top: handsTop }),
    at({ left: 56, top: handsTop + hands.height + 40, width: 560 }, [
      note(say('purchase A', 'compra A'), night.muted),
      label(say('reserved', 'reservada'), 96, ACCENT),
    ]),
    at({ left: 700, top: handsTop + hands.height + 40, width: 420 }, [
      note(say('stock', 'estoque'), night.muted),
      element('div', { display: 'flex', alignItems: 'center', columnGap: 22 }, [
        label('1', 96, night.ink),
        image(
          shape(
            { width: 76, height: 50 },
            '<path d="M0 25H70M48 3L70 25L48 47" fill="none" stroke="#f5f5f7" stroke-width="9"/>',
          ),
        ),
        label('0', 96, night.ink),
      ]),
    ]),
    at({ left: 1150, top: handsTop + hands.height + 40, width: 540 }, [
      note(say('purchase B', 'compra B'), night.muted),
      label(say('rejected', 'recusada'), 96, night.ink),
      note(say('out of stock', 'sem estoque'), night.muted, { marginTop: 8 }),
    ]),
  ]);
  return { height, tree };
}

// What he wants to do pulls away from what he can do, and the orange sheet is what is left between.
async function ambition(locale: Locale) {
  const size = { width: WIDTH, height: 1520 };
  const climb = (rise: number) => (x: number) => 1290 - rise * Math.max(0, x / WIDTH) ** 2.2;
  const words = ui[locale].ambitionChart;
  const code = await screen(size, {
    file: 'score.py',
    first: 27,
    type: 30,
    tilt: -7,
    x: 1010,
    y: 1240,
  });
  const whole = (data: Buffer) =>
    image(picture(data, size), { position: 'absolute', left: 0, top: 0 });
  const { ink } = PALETTE.light;
  const tree = canvas(size, 'light', [
    whole(await sheet(size, ACCENT, climb(980), 5)),
    whole(await sheet(size, code, climb(340), 23)),
    at({ left: 56, top: 66, width: 1300 }, [title(words.title, 132, ink)]),
    at({ left: 420, top: 660, width: 800 }, [label(words.want, 96, ink)]),
    at(
      { right: 56, top: 716, width: 620 },
      words.gap.map((line) =>
        element('div', { display: 'flex', justifyContent: 'flex-end' }, [label(line, 78, ink)]),
      ),
    ),
    at({ left: 56, bottom: 62, width: 940 }, [label(words.can, 96, PALETTE.dark.ink)]),
    element(
      'div',
      {
        display: 'flex',
        alignItems: 'center',
        columnGap: 20,
        position: 'absolute',
        left: 56,
        top: 1130,
      },
      [
        note(words.time, ink),
        image(
          shape(
            { width: 150, height: 40 },
            '<path d="M0 20H144M126 2L144 20L126 38" fill="none" stroke="#000" stroke-width="7"/>',
          ),
        ),
      ],
    ),
  ]);
  return { height: size.height, tree };
}

type Moment = { hour: number; when: Words; name: Words; note?: Words; art?: string; size?: number };

// The hours are counted from the restart, on december 22 at 13:44 in porto alegre.
const RACE: readonly Moment[] = [
  {
    hour: 0,
    when: { en: 'dec 22, 1:44 pm', 'pt-BR': '22/12, 13h44' },
    name: { en: 'i delete it all and start over', 'pt-BR': 'apago tudo e recomeço' },
    art: 'eraser',
    size: 190,
  },
  {
    hour: 0.85,
    when: { en: 'dec 22, 2:35 pm', 'pt-BR': '22/12, 14h35' },
    name: { en: 'one car, one track, one ghost', 'pt-BR': 'um carro, uma pista, um fantasma' },
    art: 'toy-car',
    size: 200,
  },
  {
    hour: 9.63,
    when: { en: 'dec 22, 11:22 pm', 'pt-BR': '22/12, 23h22' },
    name: { en: 'six cars', 'pt-BR': 'seis carros' },
  },
  {
    hour: 14.82,
    when: { en: 'dec 23, 4:33 am', 'pt-BR': '23/12, 4h33' },
    name: {
      en: 'story, three tracks, accounts and server',
      'pt-BR': 'história, três pistas, contas e servidor',
    },
    art: 'cabinet',
    size: 400,
  },
  {
    hour: 26.38,
    when: { en: 'dec 23, 4:07 pm', 'pt-BR': '23/12, 16h07' },
    name: { en: '26 screens become 10', 'pt-BR': 'de 26 telas para 10' },
    note: { en: 'and no more story', 'pt-BR': 'e sem a história' },
    art: 'basket',
    size: 380,
  },
  {
    hour: 33.88,
    when: { en: 'dec 23, 11:37 pm', 'pt-BR': '23/12, 23h37' },
    name: {
      en: 'anime look, nitro and colored smoke',
      'pt-BR': 'visual anime, nitro e fumaça colorida',
    },
    art: 'spray-can',
    size: 400,
  },
  {
    hour: 46.65,
    when: { en: 'dec 24, 12:23 pm', 'pt-BR': '24/12, 12h23' },
    name: {
      en: 'the track owner and the golden paint',
      'pt-BR': 'o dono da pista e a pintura dourada',
    },
    art: 'trophy',
    size: 200,
  },
  {
    hour: 50.15,
    when: { en: 'dec 24, 3:53 pm', 'pt-BR': '24/12, 15h53' },
    name: { en: 'open to everyone', 'pt-BR': 'aberto para todo mundo' },
    art: 'garage-open',
    size: 230,
  },
];

// The work on a tape measure, drawn to scale: one mark per hour, from the restart to the launch.
async function raceTimeline(locale: Locale) {
  const start = 1010;
  const hour = 64;
  const end = start + 50.15 * hour;
  const height = Math.round(end + 330);
  const tape = { left: 90, width: 170 };
  const { ink, muted } = PALETTE.light;
  const say = (en: string, pt: string) => ({ en, 'pt-BR': pt })[locale];
  const house = await cutout('tape-measure', { width: 330, height: 330 });
  const blade = { width: tape.width, height: Math.round(end - start) + 200 };
  const marks = Array.from({ length: 51 }, (_, count) => {
    const y = 170 + count * hour;
    const size = count % 10 === 0 ? 170 : count % 5 === 0 ? 92 : 52;
    return `<path d="M${String(tape.width)} ${String(y)}h${String(-size)}" stroke="#000" stroke-width="${count % 10 === 0 ? '10' : '6'}"/>`;
  });
  const body = `<rect width="100%" height="100%" fill="${ACCENT}"/>${marks.join('')}`;
  const hook = shape(
    { width: 220, height: 44 },
    '<path d="M0 0H220V44H196V22H0Z" fill="#424245"/>',
  );
  const hours = [10, 20, 30, 40].map((count) =>
    at({ left: tape.left + 14, top: start + count * hour + 12 }, [label(String(count), 84, ink)]),
  );
  // The first two are less than an hour apart, so the second name steps down from its mark.
  const place = (moment: Moment) => start + (moment.hour === 0.85 ? 232 : moment.hour * hour);
  const moments = await Promise.all(
    RACE.map(async (moment) => {
      const top = place(moment);
      const mark = start + moment.hour * hour;
      const box = { width: 440, height: moment.size ?? 0 };
      const art = moment.art ? await cutout(moment.art, box) : undefined;
      const line = shape(
        { width: 80, height: top - mark + 20 },
        `<path d="M0 10H30L50 ${String(top - mark + 10)}H80" fill="none" stroke="#000" stroke-width="8"/>`,
      );
      return [
        image(line, { position: 'absolute', left: tape.left + tape.width, top: mark - 10 }),
        at({ left: 360, top: top - 30, width: moment.hour === 0 ? 800 : 900 }, [
          note(moment.when[locale], muted),
          label(moment.name[locale], 84, ink),
          ...(moment.note ? [note(moment.note[locale], ink, { marginTop: 14 })] : []),
        ]),
        ...(art
          ? [image(art, { position: 'absolute', left: 1460 - art.width / 2, top: top - 30 })]
          : []),
      ];
    }),
  );
  const car = await cutout('toy-car', { width: 184, height: 184 });
  const six = [0, 1, 2, 3, 4, 5].map((index) =>
    image(car, {
      position: 'absolute',
      left: 1100 + (index % 3) * 200,
      top: start + 9.63 * hour - 30 + Math.floor(index / 3) * 130,
    }),
  );
  const tree = canvas({ width: WIDTH, height }, 'light', [
    at({ left: 56, top: 66, width: 1640 }, [
      title(say('50 hours and 9 minutes', '50 horas e 9 minutos'), 140, ink),
    ]),
    at({ left: 56, top: 300, width: 1500 }, [
      note(say('before the count: dec 22, 11:15 am', 'antes da contagem: 22/12, 11h15'), muted),
      label('Barriga Cheia', 84, ink),
      note(
        say(
          'the first game. at 12:16 pm it was online, closed',
          'o primeiro jogo. às 12h16 estava no ar, fechado',
        ),
        ink,
        { marginTop: 14 },
      ),
    ]),
    image(shape(blade, body), { position: 'absolute', left: tape.left, top: start - 170 }),
    image(hook, { position: 'absolute', left: tape.left - 25, top: end + 30 }),
    ...hours,
    image(house, { position: 'absolute', left: tape.left - 50, top: start - 380 }),
    at({ left: 360, top: start - 106 }, [
      note(say('the count starts here', 'a contagem começa aqui'), ink),
    ]),
    ...moments.flat(),
    ...six,
    at({ left: 360, top: end + 200 }, [
      note(say('the count ends here: 50h 09m', 'a contagem termina aqui: 50h09'), ink),
    ]),
  ]);
  return { height, tree };
}

const CHANGE: readonly Step[] = [
  {
    name: { en: 'research', 'pt-BR': 'pesquisa' },
    note: { en: 'one agent', 'pt-BR': 'um agente' },
    art: 'card-drawer',
  },
  {
    name: { en: 'implementation', 'pt-BR': 'implementação' },
    note: { en: 'one agent', 'pt-BR': 'um agente' },
    art: 'hammer',
  },
  {
    name: { en: 'review and tests', 'pt-BR': 'revisão e testes' },
    note: {
      en: 'another agent, in a copy of the project',
      'pt-BR': 'outro agente, em uma cópia do projeto',
    },
    art: 'toy-car-vise',
  },
  {
    name: { en: 'release', 'pt-BR': 'publicação' },
    note: { en: 'at an address closed by login', 'pt-BR': 'em endereço fechado por login' },
    art: 'garage-closed',
  },
];

// Agents build on one side and he plays on the other. The cord of the controller is the way back.
async function raceChange(locale: Locale) {
  const last = HEAD + 3 * TILE.height;
  const out = last + TILE.height;
  const height = out + 560;
  const { ink, muted } = PALETTE.light;
  const say = (en: string, pt: string) => ({ en, 'pt-BR': pt })[locale];
  const pad = await cutout('gamepad', { width: 540, height: 440 });
  const padLeft = 190;
  const padTop = last + 90;
  const plug = { x: padLeft + pad.width * 0.504, y: padTop + 6 };
  const goal = HEAD + 280;
  const way =
    `M${String(plug.x)} ${String(plug.y)}C${String(plug.x - 40)} ${String(plug.y - 190)} 130 ${String(plug.y - 60)} 130 ${String(plug.y - 330)}` +
    `S170 ${String(goal + 900)} 130 ${String(goal + 560)}S150 ${String(goal)} 420 ${String(goal)}H${String(HALF)}`;
  const cord = shape(
    { width: HALF, height: out },
    `<g fill="none"><path d="${way}" stroke="#c9742c" stroke-width="22"/>` +
      `<path d="${way}" stroke="${ACCENT}" stroke-width="15"/></g>`,
  );
  const steps = await Promise.all(
    CHANGE.map((step, index) => tile(step, index + 1, 1, HEAD + index * TILE.height, locale)),
  );
  const open = await cutout('garage-open', { width: 640, height: 440 });
  const head = (text: string, tone: Tone, left: number) =>
    element(
      'div',
      {
        display: 'flex',
        alignItems: 'center',
        position: 'absolute',
        left,
        top: 0,
        width: HALF,
        height: HEAD,
        padding: '34px 0 0 56px',
        backgroundColor: PALETTE[tone].background,
      },
      title(text, 126, PALETTE[tone].ink),
    );
  const tree = canvas({ width: WIDTH, height }, 'light', [
    head(say('me', 'eu'), 'light', 0),
    head(say('agents', 'agentes'), 'dark', HALF),
    ...steps,
    element('div', {
      position: 'absolute',
      left: 0,
      top: HEAD,
      width: HALF,
      height: 6,
      backgroundColor: '#000000',
    }),
    at({ left: 230, top: goal + 640, width: 600 }, [
      label(say('not good yet? back to the start', 'não ficou bom? volta ao começo'), 96, ink),
      note(say('with what i felt while playing', 'com o que eu senti jogando'), muted, {
        marginTop: 20,
      }),
    ]),
    image(pad, { position: 'absolute', left: padLeft, top: padTop }),
    image(cord, { position: 'absolute', left: 0, top: 0 }),
    at({ left: 56, top: last + 40 }, [label('5', 120, ink)]),
    at({ left: 56, top: out - 54 - 58 - 20 - 91, width: 760 }, [
      label(say('i play', 'eu jogo'), 96, ink),
      note(say('on a computer and a phone', 'no computador e no celular'), muted, {
        marginTop: 20,
      }),
    ]),
    element('div', {
      position: 'absolute',
      left: 0,
      top: out,
      width: WIDTH,
      height: 6,
      backgroundColor: '#000000',
    }),
    at({ left: 56, top: out + 150, width: 880 }, [
      label(say('good? it goes public', 'ficou bom? vai para o público'), 96, ink),
      note(say('i am the one who decides', 'quem decide sou eu'), muted, { marginTop: 20 }),
    ]),
    image(open, { position: 'absolute', left: 1030, top: out + 70 }),
    arrow(HALF, goal, 0),
    ...[1, 2, 3].map((line) => arrow(WIDTH - 96, HEAD + line * TILE.height, 90)),
    arrow(HALF, last + 280, 180),
    arrow(HALF - 96, out, 90),
  ]);
  return { height, tree };
}

// The race runs twice: the metronome, which is the physics, stands on the seam between both sides.
async function raceArchitecture(locale: Locale) {
  const split = 270;
  const replay = split + 1130;
  const store = replay + 760;
  const height = store + 830;
  const { ink, muted } = PALETTE.light;
  const night = PALETTE.dark;
  const say = (en: string, pt: string) => ({ en, 'pt-BR': pt })[locale];
  const metronome = await cutout('metronome', { width: 460, height: 760 });
  const cassette = await cutout('cassette', { width: 520, height: 400 });
  const stopwatch = await cutout('stopwatch', { width: 520, height: 400 });
  const cabinet = await cutout('cabinet', { width: 520, height: 420 });
  const table = await cutout('table', { width: 540, height: 400 });
  const centered = (art: Picture, column: 0 | 1, top: number) =>
    image(art, { position: 'absolute', left: column * HALF + (HALF - art.width) / 2, top });
  const text = (
    place: Record<string, number>,
    name: string,
    line: string,
    dark: boolean,
    size = 96,
  ) =>
    at(place, [
      label(name, size, dark ? night.ink : ink),
      note(line, dark ? night.muted : muted, { marginTop: 18 }),
    ]);
  const tree = canvas({ width: WIDTH, height }, 'light', [
    at({ left: 56, top: 66, width: 1640 }, [
      title(say('the same physics, both sides', 'a mesma física nos dois lados'), 116, ink),
    ]),
    element('div', {
      position: 'absolute',
      left: HALF,
      top: split,
      width: HALF,
      height: store - split,
      backgroundColor: night.background,
    }),
    element('div', {
      position: 'absolute',
      left: 0,
      top: store,
      width: WIDTH,
      height: height - store,
      backgroundColor: night.background,
    }),
    text(
      { left: 56, top: split + 70, width: 720 },
      say('browser', 'navegador'),
      say('Three.js draws the race', 'o Three.js desenha a corrida'),
      false,
    ),
    text(
      { left: HALF + 56, top: split + 70, width: 760 },
      'Worker',
      say('on Cloudflare, draws nothing', 'na Cloudflare, sem desenhar'),
      true,
    ),
    image(metronome, { position: 'absolute', left: HALF - 201, top: split + 310 }),
    at({ left: 56, top: split + 620, width: 540 }, [
      note(
        say('physics in fixed steps, 60 per second', 'física em passos fixos, 60 por segundo'),
        ink,
      ),
    ]),
    at({ left: HALF + 260, top: split + 620, width: 590 }, [
      note(say('the same physics, the same steps', 'a mesma física, os mesmos passos'), night.ink),
    ]),
    centered(cassette, 0, replay),
    centered(stopwatch, 1, replay),
    text(
      { left: 56, top: replay + 450, width: 760 },
      say('commands', 'comandos'),
      say('recorded during the race', 'gravados durante a corrida'),
      false,
    ),
    text(
      { left: HALF + 56, top: replay + 450, width: 780 },
      say('checks the time', 'confere o tempo'),
      say('runs the race again from them', 'corre de novo com os comandos'),
      true,
    ),
    ...[0, 1].map((column) =>
      element('div', {
        position: 'absolute',
        left: column * HALF,
        top: store,
        width: HALF,
        height: 6,
        backgroundColor: night.ink,
      }),
    ),
    element('div', {
      position: 'absolute',
      left: HALF - 3,
      top: store,
      width: 6,
      height: height - store,
      backgroundColor: night.ink,
    }),
    centered(cabinet, 0, store + 80),
    centered(table, 1, store + 90),
    text(
      { left: 56, top: store + 550, width: 780 },
      'D1',
      say('accounts, best times and replays', 'contas, recordes e gravações'),
      true,
    ),
    text(
      { left: HALF + 56, top: store + 550, width: 790 },
      'Durable Object',
      say('one room per duel, two players', 'uma sala por duelo, dois jogadores'),
      true,
    ),
    arrow(HALF, replay + 200, 0),
    arrow(HALF, store, 135),
    arrow(WIDTH - 96, store, 90),
  ]);
  return { height, tree };
}

const zigzag = {
  sides: [
    { en: 'judgment', 'pt-BR': 'julgamento' },
    { en: 'code', 'pt-BR': 'código' },
  ],
  path: [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
    [1, 2],
    [0, 2],
  ],
} as const satisfies Flow;

const review = {
  sides: [
    { en: 'me', 'pt-BR': 'eu' },
    { en: 'agents', 'pt-BR': 'agentes' },
  ],
  path: [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
    [0, 2],
    [1, 2],
    [1, 3],
    [0, 3],
  ],
} as const satisfies Flow;

const FIGURES = {
  'ambition-gap': ambition,
  'agent-every-role': everyRole,
  'harness-flow': (locale: Locale) => flow(HARNESS, zigzag, locale),
  'understanding-levels': understanding,
  'stock-reservation': reservation,
  'planning-flow': (locale: Locale) => flow(PLANNING, review, locale),
  'race-timeline': raceTimeline,
  'race-change-flow': raceChange,
  'race-architecture': raceArchitecture,
};

await Promise.all(
  Object.entries(FIGURES).flatMap(([name, draw]) =>
    LOCALES.map(async (locale) => {
      const { tree, height } = await draw(locale);
      const file = path.join(ROOT, 'src', 'assets', 'posts', `${name}.${locale}.png`);
      await sharp(await render(tree, WIDTH, height))
        .png({ palette: true, quality: 90 })
        .toFile(file);
      process.stdout.write(`${path.relative(ROOT, file)} ${String(WIDTH)}x${String(height)}\n`);
    }),
  ),
);
