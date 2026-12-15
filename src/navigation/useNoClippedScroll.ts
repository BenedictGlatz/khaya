/**
 * On iOS and Android there is nothing to do: a clipped view cannot be scrolled
 * there. The web version (`useNoClippedScroll.web.ts`) undoes the browser's
 * scrolling of clipped views; this one keeps the import working on native.
 * @returns Nothing
 */
const useNoClippedScroll = (): void => undefined;

export default useNoClippedScroll;
