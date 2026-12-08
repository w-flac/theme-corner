/**
 * 移动端菜单按钮动画切换和菜单显示控制
 */
document.addEventListener("DOMContentLoaded", () => {
  const menuToggle = document.getElementById("mobile-btn");
  const menuPanel = document.getElementById("mobile-menu-panel");
  const iconBar = document.getElementById("icon-bar");
  const iconClose = document.getElementById("icon-close");

  if (!menuToggle || !menuPanel || !iconBar || !iconClose) return;

  const closeMenu = () => {
    document.body.classList.remove("overflow-hidden");
    iconBar.classList.remove("hidden");
    iconClose.classList.add("hidden");
    menuPanel.classList.remove("opacity-100", "scale-100");
    menuPanel.classList.add("opacity-0", "scale-95");

    setTimeout(() => {
      menuPanel.classList.remove("pointer-events-auto");
      menuPanel.classList.add("pointer-events-none");
      menuPanel.setAttribute("aria-hidden", "true");
    }, 200);
  };

  const openMenu = () => {
    document.body.classList.add("overflow-hidden");
    menuPanel.classList.remove("pointer-events-none");
    menuPanel.classList.add("pointer-events-auto");
    menuPanel.removeAttribute("aria-hidden");
    void menuPanel.offsetHeight;
    menuPanel.classList.remove("opacity-0", "scale-95");
    menuPanel.classList.add("opacity-100", "scale-100");

    const hideMenu = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (target && !menuToggle.contains(target) && !menuPanel.contains(target)) {
        closeMenu();
        document.removeEventListener("click", hideMenu);
      }
    };
    setTimeout(() => {
      document.addEventListener("click", hideMenu);
    }, 100);
  };

  menuToggle.addEventListener("click", () => {
    const isHidden = menuPanel.classList.contains("pointer-events-none");
    if (isHidden) {
      iconBar.classList.add("hidden");
      iconClose.classList.remove("hidden");
      openMenu();
    } else {
      closeMenu();
    }
  });
});
