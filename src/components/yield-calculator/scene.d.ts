export function mountScene(
  el: HTMLElement,
  initialYears: number,
  onTerm: (years: number) => void,
): { setYears(value: number): void; dispose(): void };
