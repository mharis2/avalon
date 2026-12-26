// Small things the lake's files share

export const TAU = Math.PI * 2;

// Players who asked their device for less motion get still water and no springs
export const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

// A short buzz, on phones that can. Browsers only allow it after the first tap
export function buzz(ms) {
    if (!calm.matches && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(ms);
}

// '#ff8800' as three numbers from 0 to 1
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
