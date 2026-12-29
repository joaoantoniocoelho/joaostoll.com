import type { Locale } from './locale.ts';
import { ui } from './ui.ts';

const FENCE = /^\s*(```|~~~)/;
const IMPORT = /^import .+ from ['"].+['"];?$/;
const COMPONENT = /^<([A-Z]\w*)\b[^>]*\/>$/;
const IMAGE = /!\[([^\]]*)\]\([^)]*\)/g;
const LABEL = /\blabel="([^"]+)"/;
const INLINE_CODE = /`[^`]*`/g;
const MDX_SYNTAX = /<\/?[A-Za-z]|[{}]|^(import|export)\s/;

// What a component says to someone who cannot see it, in the words its page already uses.
const COMPONENT_TEXT: Record<string, (locale: Locale, tag: string) => string | undefined> = {
  AmbitionChart: (locale) => {
    const chart = ui[locale].ambitionChart;
    return `[chart: ${chart.title}. ${chart.description} ${chart.caption}]`;
  },
  Clip: (_locale, tag) => {
    const label = LABEL.exec(tag)?.[1];
    return label && `[video: ${label}]`;
  },
};

// Turns the body of an mdx text into markdown that reads on its own, one heading level deeper so it
// fits under its title. It fails on mdx it does not know: a component must gain a text above instead
// of leaking its tag or vanishing without anyone noticing.
export function mdxToMarkdown(body: string, locale: Locale): string {
  const output: string[] = [];
  let insideFence = false;
  for (const line of body.split('\n')) {
    const isFence = FENCE.test(line);
    if (isFence) insideFence = !insideFence;
    if (isFence || insideFence) {
      output.push(line);
      continue;
    }
    if (IMPORT.test(line)) continue;
    // A dropped import leaves two blank lines in a row.
    if (line === '' && !output.at(-1)) continue;
    output.push(proseLine(line, locale));
  }
  return output.join('\n').trim();
}

function proseLine(line: string, locale: Locale): string {
  const component = COMPONENT.exec(line.trim())?.[1];
  const text = component ? COMPONENT_TEXT[component]?.(locale, line) : undefined;
  if (text) return text;
  if (MDX_SYNTAX.test(line.replace(INLINE_CODE, ''))) {
    throw new Error(`no plain text for this mdx, add it to src/lib/plain-text.ts: ${line}`);
  }
  return line.replace(IMAGE, '[image: $1]').replace(/^(#{1,5}) /, '#$1 ');
}
