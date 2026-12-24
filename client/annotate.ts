/** Кусок расшифровки: обычный текст, имя говорящего или фраза, из которой взята задача. */
export type Fragment = { kind: 'text' | 'speaker' | 'quote'; text: string };

// «Олег: », «Анна Петрова: », «10:42 Олег: » в начале строки.
const SPEAKER = /^(?:\[?\d{1,2}:\d{2}(?::\d{2})?\]?[ \t]+)?\p{Lu}[^:\n.!?]{0,40}:(?=\s)/gmu;

/** Делит расшифровку на фрагменты. Вместе они всегда дают исходный текст. */
export function annotate(transcript: string, quote: string | null): Fragment[] {
  const start = quote ? transcript.indexOf(quote) : -1;
  if (!quote || start === -1) return splitSpeakers(transcript);

  const end = start + quote.length;
  return [
    ...splitSpeakers(transcript.slice(0, start)),
    { kind: 'quote', text: quote },
    ...splitSpeakers(transcript.slice(end), false),
  ];
}

/** Кусок после цитаты начинается с середины строки, говорящего там быть не может. */
function splitSpeakers(text: string, startsLine = true): Fragment[] {
  const fragments: Fragment[] = [];
  let position = 0;
  for (const { index, 0: speaker } of text.matchAll(SPEAKER)) {
    if (index === 0 && !startsLine) continue;
    if (index > position) fragments.push({ kind: 'text', text: text.slice(position, index) });
    fragments.push({ kind: 'speaker', text: speaker });
    position = index + speaker.length;
  }
  if (position < text.length) fragments.push({ kind: 'text', text: text.slice(position) });
  return fragments;
}
