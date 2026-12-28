export function mountCalculator(
  el: HTMLElement,
  language: string,
  modes: number[][],
): { setLanguage(next: string): void; destroy(): void };
