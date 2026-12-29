import { useEffect } from "react";

const APP = "CodeArena";

/**
 * The browser tab, the history and a screen reader name a page by its title: the page's own first heading, in the language
 * it is shown in, also when it arrives with the data. The city itself is simply CodeArena.
 */
export function usePageTitle(pathname: string): void {
  useEffect(() => {
    const root = document.querySelector("#root") ?? document.body;
    const name = () => {
      const heading = root.querySelector("main h1")?.textContent?.replace(/\s+/g, " ").trim();
      document.title = heading ? `${heading} · ${APP}` : APP;
    };
    // Nothing is watched in the city: its panels change all the time and none of them is a page.
    if (pathname === "/") {
      document.title = APP;
      return;
    }
    name();
    const watcher = new MutationObserver(name);
    watcher.observe(root, { childList: true, characterData: true, subtree: true });
    return () => watcher.disconnect();
  }, [pathname]);
}
