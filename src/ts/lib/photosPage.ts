type PhotoItemData = {
  url: string;
  title: string;
  desc: string;
  group: string;
  date: string;
  tags: string[];
  camera: string;
  lens: string;
  resolution: string;
  specs: Array<{ label: string; value: string }>;
};

const BENTO_BASE =
  "flex flex-col justify-center rounded-xl border border-gray-200/60 bg-gray-50/80 px-3.5 py-2.5 dark:border-white/10 dark:bg-white/[0.04]";

const formatCameraName = (make?: string, model?: string): string => {
  const m = (make || "").trim();
  const mod = (model || "").trim();
  if (!m) return mod;
  if (!mod) return m;
  return mod.toLowerCase().startsWith(m.toLowerCase()) ? mod : `${m} ${mod}`;
};

const readPhotoData = (el: HTMLElement): PhotoItemData => {
  const { dataset } = el;
  const specs: Array<{ label: string; value: string }> = [];

  const camera = formatCameraName(dataset.exifMake, dataset.exifModel);
  const lens = (dataset.exifLens || "").trim();
  const resolution =
    dataset.exifWidth && dataset.exifHeight ? `${dataset.exifWidth} × ${dataset.exifHeight}` : "";

  if (dataset.exifFocal) specs.push({ label: "焦距", value: `${dataset.exifFocal}mm` });
  if (dataset.exifAperture) specs.push({ label: "光圈", value: `f/${dataset.exifAperture}` });
  if (dataset.exifShutter) {
    const shutter = dataset.exifShutter.endsWith("s") ? dataset.exifShutter : `${dataset.exifShutter}s`;
    specs.push({ label: "快门", value: shutter });
  }
  if (dataset.exifIso) specs.push({ label: "ISO", value: dataset.exifIso });

  const groupLabel =
    el.querySelector("[data-photo-group-label]")?.textContent?.trim() || dataset.photoGroup || "";

  return {
    url: dataset.photoUrl || "",
    title: dataset.photoTitle || "",
    desc: dataset.photoDesc || "",
    group: groupLabel,
    date: dataset.photoDate || "",
    tags: dataset.photoTags ? dataset.photoTags.split(",").map((t) => t.trim()).filter(Boolean) : [],
    camera,
    lens,
    resolution,
    specs,
  };
};

const createBentoCard = (full: boolean): HTMLDivElement => {
  const card = document.createElement("div");
  card.className = full ? `col-span-2 ${BENTO_BASE}` : BENTO_BASE;
  return card;
};

const createLabel = (text: string): HTMLParagraphElement => {
  const p = document.createElement("p");
  p.className = "text-[11px] font-medium text-gray-400 dark:text-white/45";
  p.textContent = text;
  return p;
};

const buildBentoTiles = (data: PhotoItemData): HTMLDivElement[] => {
  const tiles: HTMLDivElement[] = [];

  if (data.desc || data.tags.length > 0) {
    const summaryCard = createBentoCard(true);
    summaryCard.appendChild(createLabel("简介"));

    if (data.desc) {
      const descEl = document.createElement("p");
      descEl.className = "mt-1 text-xs leading-relaxed text-gray-700 dark:text-white/80";
      descEl.textContent = data.desc;
      summaryCard.appendChild(descEl);
    }

    if (data.tags.length > 0) {
      const tagsWrap = document.createElement("div");
      tagsWrap.className = "mt-2 flex flex-wrap gap-1.5";
      data.tags.forEach((tag) => {
        const span = document.createElement("span");
        span.className =
          "rounded-full border border-dashed border-gray-200/80 px-2 py-0.5 text-[11px] text-gray-500 dark:border-white/10 dark:text-white/60";
        span.textContent = `# ${tag}`;
        tagsWrap.appendChild(span);
      });
      summaryCard.appendChild(tagsWrap);
    }
    tiles.push(summaryCard);
  }

  if (data.camera || data.lens) {
    const deviceCard = createBentoCard(true);
    deviceCard.appendChild(createLabel("拍摄设备"));
    if (data.camera) {
      const camEl = document.createElement("p");
      camEl.className = "mt-1 break-words font-mono text-xs font-medium text-gray-900 dark:text-white";
      camEl.textContent = data.camera;
      deviceCard.appendChild(camEl);
    }
    if (data.lens) {
      const lensEl = document.createElement("p");
      lensEl.className = "mt-0.5 break-words font-mono text-[11px] leading-relaxed text-gray-500 dark:text-white/60";
      lensEl.textContent = data.lens;
      deviceCard.appendChild(lensEl);
    }
    tiles.push(deviceCard);
  }

  data.specs.forEach(({ label, value }, idx) => {
    const isOrphanLast = data.specs.length % 2 === 1 && idx === data.specs.length - 1;
    const card = createBentoCard(isOrphanLast);
    card.appendChild(createLabel(label));
    const valEl = document.createElement("p");
    valEl.className = "mt-1 font-mono text-xs font-medium text-gray-900 dark:text-white/95";
    valEl.textContent = value;
    card.appendChild(valEl);
    tiles.push(card);
  });

  if (data.resolution) {
    const resCard = createBentoCard(true);
    resCard.appendChild(createLabel("分辨率"));
    const resEl = document.createElement("p");
    resEl.className = "mt-1 font-mono text-xs font-medium text-gray-900 dark:text-white/95";
    resEl.textContent = data.resolution;
    resCard.appendChild(resEl);
    tiles.push(resCard);
  }

  return tiles;
};

const buildMetaTiles = (data: PhotoItemData): HTMLDivElement[] => {
  const metaItems: Array<{ label: string; value: string; mono?: boolean }> = [];
  if (data.group) metaItems.push({ label: "分组", value: data.group });
  if (data.date) metaItems.push({ label: "时间", value: data.date, mono: true });

  return metaItems.map(({ label, value, mono }) => {
    const card = createBentoCard(metaItems.length === 1);
    card.appendChild(createLabel(label));
    const valEl = document.createElement("p");
    valEl.className = mono
      ? "mt-1 truncate font-mono text-xs font-medium text-gray-800 dark:text-white/90"
      : "mt-1 truncate text-xs font-medium text-gray-800 dark:text-white/90";
    valEl.textContent = value;
    card.appendChild(valEl);
    return card;
  });
};

const layoutJustifiedGrid = (container: HTMLElement): void => {
  const items = Array.from(container.querySelectorAll<HTMLElement>("[data-photo-item]"));
  if (items.length === 0) return;

  const width = container.clientWidth;
  if (width <= 0) return;

  const gap = 12;
  const targetHeight = width < 640 ? 170 : width < 1024 ? 220 : 250;

  let row: Array<{ el: HTMLElement; ratio: number }> = [];
  let rowRatioSum = 0;

  const flushRow = (isLastRow: boolean) => {
    if (row.length === 0) return;
    const totalGap = gap * (row.length - 1);
    const idealHeight = (width - totalGap) / rowRatioSum;
    const projectedWidth = rowRatioSum * targetHeight + totalGap;
    const shouldJustify = !isLastRow || idealHeight <= targetHeight * 1.25 || projectedWidth > width;
    const rowHeight = shouldJustify ? idealHeight : targetHeight;

    let usedWidth = 0;
    row.forEach(({ el, ratio }, idx) => {
      const isRowEnd = shouldJustify && idx === row.length - 1;
      const itemWidth = isRowEnd ? width - totalGap - usedWidth : Math.round(rowHeight * ratio);
      usedWidth += itemWidth;
      el.style.height = `${Math.max(Math.round(rowHeight), 1)}px`;
      el.style.width = `${Math.max(itemWidth, 1)}px`;
    });
  };

  items.forEach((el) => {
    const img = el.querySelector("img");
    let ratio = Number(el.dataset.ratio) || 4 / 3;
    if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
      ratio = img.naturalWidth / img.naturalHeight;
    }
    ratio = Math.min(Math.max(ratio, 0.55), 2.5);

    row.push({ el, ratio });
    rowRatioSum += ratio;

    const projectedWidth = rowRatioSum * targetHeight + gap * (row.length - 1);
    if (projectedWidth >= width) {
      flushRow(false);
      row = [];
      rowRatioSum = 0;
    }
  });

  flushRow(true);
};

const initJustifiedGrid = (): void => {
  const grid = document.getElementById("photo-justified-grid");
  if (!grid) return;

  let rafId = 0;
  const scheduleLayout = () => {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      layoutJustifiedGrid(grid);
    });
  };

  scheduleLayout();

  grid.querySelectorAll("img").forEach((img) => {
    if (!img.complete) {
      img.addEventListener("load", scheduleLayout, { once: true });
    }
  });

  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(scheduleLayout).observe(grid);
  } else {
    window.addEventListener("resize", scheduleLayout);
  }
};

document.addEventListener("DOMContentLoaded", () => {
  initJustifiedGrid();

  const modal = document.getElementById("photo-lightbox-modal");
  const triggers = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-photo-trigger]"));
  if (!modal || triggers.length === 0) return;

  const imgEl = document.getElementById("photo-modal-img") as HTMLImageElement | null;
  const titleEl = document.getElementById("photo-modal-title");
  const counterEl = document.getElementById("photo-modal-counter");
  const originEl = document.getElementById("photo-modal-origin") as HTMLAnchorElement | null;
  const bentoEl = document.getElementById("photo-modal-bento");
  const metaGridEl = document.getElementById("photo-modal-meta-grid");
  const drawerEl = document.getElementById("photo-modal-drawer");
  const stageEl = document.getElementById("photo-modal-stage");
  const infoToggleBtn = document.getElementById("photo-modal-info-toggle");
  const closeBtn = document.getElementById("photo-modal-close");
  const prevBtn = document.getElementById("photo-modal-prev");
  const nextBtn = document.getElementById("photo-modal-next");

  let currentIndex = 0;
  let drawerOpen = false;
  let hasDetails = false;

  const syncDrawerState = () => {
    const visible = drawerOpen && hasDetails;
    drawerEl?.classList.toggle("hidden", !visible);
    drawerEl?.classList.toggle("flex", visible);
    infoToggleBtn?.classList.toggle("hidden", !hasDetails);
    infoToggleBtn?.classList.toggle("bg-gray-200/90", visible);
    infoToggleBtn?.classList.toggle("text-gray-900", visible);
    infoToggleBtn?.classList.toggle("dark:bg-white/20", visible);
    infoToggleBtn?.classList.toggle("dark:text-white", visible);
    infoToggleBtn?.setAttribute("aria-expanded", String(visible));
  };

  const renderModal = (index: number) => {
    currentIndex = (index + triggers.length) % triggers.length;
    const data = readPhotoData(triggers[currentIndex]);

    if (imgEl) {
      imgEl.src = data.url;
      imgEl.alt = data.title;
    }
    if (originEl) originEl.href = data.url;
    if (titleEl) titleEl.textContent = data.title;
    if (counterEl) {
      counterEl.textContent = triggers.length > 1 ? `${currentIndex + 1} / ${triggers.length}` : "";
    }

    const tiles = buildBentoTiles(data);
    const metaTiles = buildMetaTiles(data);
    hasDetails = tiles.length > 0 || metaTiles.length > 0;

    if (bentoEl) {
      bentoEl.replaceChildren(...tiles);
      bentoEl.classList.toggle("hidden", tiles.length === 0);
    }
    if (metaGridEl) {
      metaGridEl.replaceChildren(...metaTiles);
      metaGridEl.classList.toggle("hidden", metaTiles.length === 0);
    }

    syncDrawerState();

    if (prevBtn) prevBtn.classList.toggle("hidden", triggers.length <= 1);
    if (nextBtn) nextBtn.classList.toggle("hidden", triggers.length <= 1);
  };

  const openModal = (index: number) => {
    drawerOpen = false;
    renderModal(index);
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    document.body.classList.add("overflow-hidden");
  };

  const closeModal = () => {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    document.body.classList.remove("overflow-hidden");
  };

  triggers.forEach((trigger, index) => {
    trigger.addEventListener("click", () => openModal(index));
  });

  infoToggleBtn?.addEventListener("click", () => {
    if (!hasDetails) return;
    drawerOpen = !drawerOpen;
    syncDrawerState();
  });

  closeBtn?.addEventListener("click", closeModal);
  prevBtn?.addEventListener("click", () => renderModal(currentIndex - 1));
  nextBtn?.addEventListener("click", () => renderModal(currentIndex + 1));

  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  stageEl?.addEventListener("click", (e) => {
    if (e.target === stageEl) closeModal();
  });

  document.addEventListener("keydown", (e) => {
    if (modal.classList.contains("hidden")) return;
    if (e.key === "Escape") closeModal();
    if (e.key === "ArrowLeft" && triggers.length > 1) renderModal(currentIndex - 1);
    if (e.key === "ArrowRight" && triggers.length > 1) renderModal(currentIndex + 1);
  });
});
