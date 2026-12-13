// 防止闪屏：在 CSS 加载前设置主题（必须在最顶部立即执行）
(() => {
  const savedTheme = localStorage.getItem("theme");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const shouldUseDark = savedTheme === "dark" || (savedTheme === null && prefersDark);
  if (shouldUseDark) {
    document.documentElement.setAttribute("data-color-scheme", "dark");
  } else {
    document.documentElement.removeAttribute("data-color-scheme");
  }
})();

import "./lib/themeToggle";
import "./lib/mobileMenu";
import "./lib/shareModal";
import "./lib/upvote";
import "./lib/heroSwiper";
import "./lib/postLoadMore";
import "./lib/linksPage";
import "./lib/momentComment";
import "./lib/photosPage";

declare global {
  interface Window {
    toggleMenu: (button: HTMLElement) => void;
  }
}

// 将 toggleMenu 直接定义在 window 对象上，确保 HTML 中的 onclick 可以访问
window.toggleMenu = function toggleMenu(button: HTMLElement) {
  const menu = document.getElementById(`children-${button.id}`);
  if (!menu) return;

  const isHidden = menu.classList.contains("pointer-events-none");

  if (isHidden) {
    menu.classList.remove("pointer-events-none", "opacity-0", "translate-y-1");
    menu.classList.add("pointer-events-auto", "opacity-100", "translate-y-0");
    menu.removeAttribute("aria-hidden");

    const hideMenu = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (target && !button.contains(target) && !menu.contains(target)) {
        menu.classList.add("pointer-events-none", "opacity-0", "translate-y-1");
        menu.classList.remove("pointer-events-auto", "opacity-100", "translate-y-0");
        menu.setAttribute("aria-hidden", "true");
        document.removeEventListener("click", hideMenu);
      }
    };
    document.addEventListener("click", hideMenu);
  } else {
    menu.classList.add("pointer-events-none", "opacity-0", "translate-y-1");
    menu.classList.remove("pointer-events-auto", "opacity-100", "translate-y-0");
    menu.setAttribute("aria-hidden", "true");
  }
};
