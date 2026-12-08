import Swiper from "swiper";
import { Autoplay, Pagination } from "swiper/modules";

window.addEventListener("DOMContentLoaded", () => {
  const swiperEl = document.getElementById("custom-hero");
  if (!(swiperEl instanceof HTMLElement)) return;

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
        el: ".swiper-pagination",
        clickable: true,
        renderBullet: (_index: number, className: string) => `<span class="${className}"></span>`,
      },
    });
  } catch (error) {
    console.error("❌ Swiper 初始化失败:", error);
  }
});
