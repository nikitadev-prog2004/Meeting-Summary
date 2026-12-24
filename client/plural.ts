const rules = new Intl.PluralRules('ru');

/** plural(3, 'задача', 'задачи', 'задач') → «3 задачи» */
export function plural(count: number, one: string, few: string, many: string) {
  const rule = rules.select(count);
  const word = rule === 'one' ? one : rule === 'few' ? few : many;
  return `${count.toLocaleString('ru-RU')} ${word}`;
}
