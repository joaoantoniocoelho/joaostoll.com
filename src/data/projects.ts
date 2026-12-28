export type Localized<T> = {
  en: T;
  'pt-BR': T;
};

export type ProjectStatus = 'live' | 'coming-soon';

export type Project = {
  slug: string;
  status: ProjectStatus;
  name: string;
  url: string;
  // Short line for the home page tiles; oneLiner carries the full pitch on the projects page.
  tagline: Localized<string>;
  oneLiner: Localized<string>;
  whatItDoes: Localized<string[]>;
  decisions: Localized<string[]>;
  stack: string;
  // Editorial art: a file name in src/assets/art (without extension) and the poster it was made for.
  // Without one, the poster shows the drawn cover.
  art?: string;
  tone: 'light' | 'dark';
  // Alt text of the picture of the product at the top of its page: src/assets/projects/<slug>.webp.
  bannerAlt?: Localized<string>;
};

export const projects: Project[] = [
  {
    slug: 'tech-digest',
    art: 'sieve-clippings',
    tone: 'dark',
    status: 'live',
    name: 'tech digest',
    url: 'https://digest.joaostoll.com',
    tagline: {
      en: 'a short list of tech links, every day.',
      'pt-BR': 'uma seleção diária de links de tecnologia.',
    },
    oneLiner: {
      en: 'tech digest is a free daily email in portuguese with up to five tech links worth opening. it checks a set of sources and filters out repeated stories.',
      'pt-BR':
        'o tech digest é um e-mail diário e grátis com até cinco links de tecnologia que valem abrir. ele procura em fontes selecionadas e tira as repetições.',
    },
    whatItDoes: {
      en: [
        'jev classifies new articles; a python score picks the ones to send.',
        'it groups repeated stories and sends the list at a set time each day.',
      ],
      'pt-BR': [
        'jev classifica os artigos; uma pontuação em python escolhe os destaques.',
        'agrupa notícias repetidas e envia a seleção no mesmo horário todos os dias.',
      ],
    },
    decisions: {
      en: [
        'jev helps identify what is relevant, but explicit weights decide the final order.',
        'the full article text is used only during analysis. sqlite keeps the metadata, the feed excerpt and the classifications.',
      ],
      'pt-BR': [
        'jev ajuda a identificar o que interessa; pesos definidos em código decidem a ordem final.',
        'o texto completo dos artigos só é usado durante a análise. no sqlite ficam os metadados, o trecho do feed e as classificações.',
      ],
    },
    stack: 'python · jev / typesafe · sqlite · astro · cloudflare workers · resend',
  },
  {
    slug: 'dono-da-pista',
    art: 'roof-ladder',
    tone: 'dark',
    bannerAlt: {
      en: 'bico, a small hatchback from the game, on the track in the afternoon with the golden paint of the owner of pátio: a ladder on the roof, a plate that reads dono, a blue flame and orange smoke behind it.',
      'pt-BR':
        'o bico, um hatch pequeno do jogo, na pista à tarde com a pintura dourada de dono do pátio: escada no teto, placa escrita dono, chama azul e fumaça laranja atrás.',
    },
    status: 'live',
    name: 'dono da pista',
    url: 'https://donodapista.com.br',
    tagline: {
      en: 'a racing game where the best time owns the track.',
      'pt-BR': 'um jogo de corrida em que o melhor tempo vira dono da pista.',
    },
    oneLiner: {
      en: 'dono da pista is a free racing game that runs in the browser, on a computer or a phone. whoever sets the best time on a track owns it until someone beats that time.',
      'pt-BR':
        'o dono da pista é um jogo de corrida grátis que roda no navegador, no computador e no celular. quem faz o melhor tempo de uma pista vira o dono dela, até alguém bater esse tempo.',
    },
    whatItDoes: {
      en: [
        'seven cars and three tracks, in the afternoon or at night. in the garage you change parts, paint, wheels, stickers, neon and smoke color.',
        "you race the ghost of the track's owner or of your own record, the game's rivals, or a friend, by link or in a live duel.",
      ],
      'pt-BR': [
        'sete carros e três pistas, à tarde ou à noite. na garagem você troca peças, pintura, rodas, adesivos, neon e cor da fumaça.',
        'dá para correr contra o fantasma do dono da pista ou do seu recorde, contra os rivais do jogo ou contra um amigo, por link ou em um duelo ao vivo.',
      ],
    },
    decisions: {
      en: [
        'the browser sends the commands, and the server runs the race again to work out the time.',
        'cars, tracks and scenery are drawn by code, with no ready-made 3d models.',
      ],
      'pt-BR': [
        'o navegador envia os comandos, e o servidor refaz a corrida para calcular o tempo.',
        'carros, pistas e cenário são desenhados por código, sem modelos 3d prontos.',
      ],
    },
    stack:
      'typescript · three.js · vite · cloudflare workers · d1 · durable objects · stripe · claude code',
  },
];
