/** The debug views are part of development, or asked for in the address (`?debug`). They never open by themselves. */
export const mayDebug = import.meta.env.DEV || (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("debug"));
