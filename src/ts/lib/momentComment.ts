type CommentWidgetModule = {
  init?: (
    selector: string,
    options: { group: string; kind: string; name: string }
  ) => void;
};

let widgetModulePromise: Promise<CommentWidgetModule> | null = null;

const getCommentWidgetUrl = (): string | null => {
  const link = document.querySelector<HTMLLinkElement>('link[href*="comment-widget.js"]');
  if (link?.href) return link.href;

  const seed = document.getElementById("moment-comment-seed");
  if (seed instanceof HTMLTemplateElement) {
    const scriptText = seed.content.querySelector("script")?.textContent || "";
    const match = scriptText.match(/["']([^"']*comment-widget\.js[^"']*)["']/);
    if (match?.[1]) return match[1];
  }
  return null;
};

const loadCommentWidget = (url: string): Promise<CommentWidgetModule> => {
  if (!widgetModulePromise) {
    widgetModulePromise = import(/* @vite-ignore */ url) as Promise<CommentWidgetModule>;
  }
  return widgetModulePromise;
};

document.addEventListener("DOMContentLoaded", () => {
  const toggleButtons = document.querySelectorAll<HTMLButtonElement>("[data-moment-comment-toggle]");
  if (toggleButtons.length === 0) return;

  const initializedPanels = new Set<string>();

  toggleButtons.forEach((btn) => {
    btn.addEventListener("click", async () => {
      const momentName = btn.dataset.momentCommentToggle;
      if (!momentName) return;

      const panel = document.querySelector<HTMLElement>(
        `[data-moment-comment-panel="${CSS.escape(momentName)}"]`
      );
      if (!panel) return;

      const shouldOpen = panel.classList.contains("hidden");
      panel.classList.toggle("hidden", !shouldOpen);
      btn.setAttribute("aria-expanded", String(shouldOpen));

      if (!shouldOpen || initializedPanels.has(momentName)) return;

      const commentWidgetUrl = getCommentWidgetUrl();
      if (!commentWidgetUrl) return;

      const mount = document.createElement("div");
      mount.id = `moment-comment-${momentName}`;
      panel.replaceChildren(mount);
      initializedPanels.add(momentName);

      try {
        const mod = await loadCommentWidget(commentWidgetUrl);
        mod.init?.(`#${CSS.escape(mount.id)}`, {
          group: "moment.halo.run",
          kind: "Moment",
          name: momentName,
        });
      } catch (err) {
        initializedPanels.delete(momentName);
        widgetModulePromise = null;
        console.error("加载官方评论组件失败:", err);
      }
    });
  });
});
