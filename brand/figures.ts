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
    steps.map(async (step, index) => {
      const [column, line] = way[index] ?? [0, 0];
      const { background, ink, muted } = PALETTE[tones[column]];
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
          top: HEAD + line * TILE.height,
          borderTop: `6px solid ${column === 0 ? '#000000' : '#f5f5f7'}`,
          backgroundColor: background,
          ...TILE,
        },
        [
          at({ left: 56, top: 40 }, [label(String(index + 1), 120, ink)]),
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
