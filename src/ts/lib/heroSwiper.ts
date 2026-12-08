import Swiper from "swiper";
import { Autoplay, Pagination } from "swiper/modules";

window.addEventListener("DOMContentLoaded", () => {
  const initSwiper = (selector: string) => {
    const swiperEl = document.getElementById(selector);
    if (!(swiperEl instanceof HTMLElement)) return;

    if (selector === "link-rss-hero") {
      swiperEl.querySelectorAll<HTMLImageElement>("img[data-fallback]").forEach((img) => {
        const applyFallback = () => {
          const fallback = img.dataset.fallback;
          if (fallback && img.getAttribute("src") !== fallback) {
            img.src = fallback;
          }
        };
        if (img.complete && img.naturalWidth === 0) {
          applyFallback();
        } else {
          img.addEventListener("error", applyFallback, { once: true });
        }
      });
    }

    try {
      new Swiper(swiperEl, {
        modules: [Autoplay, Pagination],
        direction: "horizontal",
        spaceBetween: 30,
        loop: true,
        speed: 1000,
        autoplay: {
          delay: 5000,
          disableOnInteraction: false,
        },
        pagination: {
          el: swiperEl.querySelector(".swiper-pagination") as HTMLElement | null,
          clickable: true,
          renderBullet: (_index: number, className: string) => `<span class="${className}"></span>`,
        },
      });
    } catch (error) {
      console.error(`❌ Swiper (${selector}) 初始化失败:`, error);
    }
  };

  initSwiper("custom-hero");
  initSwiper("link-rss-hero");
});
