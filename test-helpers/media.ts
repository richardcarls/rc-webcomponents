import { vi } from 'vitest';

/**
 * Stubs `window.matchMedia` for media feature queries, evaluated against `features`, such as
 * `{ pointer: 'fine', hover: 'none' }`. A query of `(name: value)` tests joined by commas matches
 * when any test matches, as a media query list does. Queries that name a feature missing from
 * `features` go to the real `matchMedia`. Restore with `mockRestore()`.
 */
export function stubMediaFeatures(features: Record<string, string>) {
  const matchMedia = window.matchMedia.bind(window);

  return vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => {
    const tests = query.split(',').map((part) => part.trim().match(/^\(([\w-]+):\s*([\w-]+)\)$/));

    if (tests.some((test) => !test || !(test[1] in features))) {
      return matchMedia(query);
    }

    return {
      matches: tests.some((test) => features[test![1]] === test![2]),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    } as unknown as MediaQueryList;
  });
}
