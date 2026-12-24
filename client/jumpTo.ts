/** Плавно прокручивает к элементу, если человек не отключил анимацию в системе. */
export function jumpTo(element: Element | null) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  element?.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
}
