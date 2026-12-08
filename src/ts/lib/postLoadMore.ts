interface PostCategory {
  spec?: {
    displayName?: string;
  };
  status?: {
    permalink?: string;
  };
}

interface PostItem {
  metadata?: {
    name?: string;
  };
  spec?: {
    title?: string;
    cover?: string;
    publishTime?: string;
  };
  status?: {
    permalink?: string;
    excerpt?: string;
  };
  categories?: PostCategory[];
  stats?: {
    visit?: number;
    upvote?: number;
    comment?: number;
  };
}

interface PostListResponse {
  items?: PostItem[];
  hasNext?: boolean;
}

// 首页文章模块点击加载更多（每次固定加载 9 条，适配 Halo 2.26+）
document.addEventListener("DOMContentLoaded", () => {
  const listEl = document.getElementById("post-module-list");
  const loadBtn = document.getElementById("post-module-load-btn") as HTMLButtonElement | null;
  if (!listEl || !loadBtn || listEl.dataset.loadMore !== "true") return;

  const PAGE_SIZE = 9;
  const defaultCover = listEl.dataset.defaultCover || "";
  const noMoreText = listEl.dataset.noMoreText || "已加载全部文章";
  const labelEl = loadBtn.querySelector<HTMLElement>("[data-load-label]");
  const defaultLabel = labelEl?.textContent || "加载更多";
  const templateCard = listEl.querySelector<HTMLLIElement>('li[id^="post-"]');

  const loadedIds = new Set(
    Array.from(listEl.querySelectorAll<HTMLLIElement>('li[id^="post-"]')).map((el) => el.id.replace(/^post-/, ""))
  );

  let currentPage = 1;
  let isLoading = false;
  let hasMore = listEl.dataset.hasNext === "true";

  const formatDate = (isoString?: string): string => {
    if (!isoString) return "";
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "";
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  };

  const createPostCard = (post: PostItem): HTMLLIElement | null => {
    if (!templateCard) return null;
    const card = templateCard.cloneNode(true) as HTMLLIElement;
    const id = post.metadata?.name || "";
    const title = post.spec?.title || "";
    const permalink = post.status?.permalink || "#";
    const cover = post.spec?.cover || defaultCover;
    const category = Array.isArray(post.categories) && post.categories.length > 0 ? post.categories[0] : null;

    card.id = `post-${id}`;

    const img = card.querySelector("img");
    if (img) {
      img.removeAttribute("srcset");
      img.removeAttribute("sizes");
      img.loading = "lazy";
      img.src = cover;
      img.alt = title;
    }

    const metaRow = card.querySelector("div > div");
    if (metaRow) {
      const dateSpan = metaRow.querySelector("span:first-child");
      if (dateSpan) dateSpan.textContent = formatDate(post.spec?.publishTime);

      let catLink = metaRow.querySelector("a");
      if (category) {
        if (!catLink) {
          catLink = document.createElement("a");
          metaRow.appendChild(catLink);
        }
        catLink.href = category.status?.permalink || "#";
        catLink.textContent = category.spec?.displayName || "";
        catLink.title = `分类：${category.spec?.displayName || ""}`;
      } else if (catLink) {
        catLink.remove();
      }
    }

    const titleLink = card.querySelector<HTMLAnchorElement>("a:has(h4)");
    if (titleLink) titleLink.href = permalink;
    const titleEl = card.querySelector("h4");
    if (titleEl) titleEl.textContent = title;

    const excerptEl = card.querySelector("p");
    if (excerptEl) excerptEl.textContent = post.status?.excerpt || "";

    const readMoreLink = card.querySelector<HTMLAnchorElement>("div > div:last-child > a");
    if (readMoreLink) readMoreLink.href = permalink;

    const statSpans = card.querySelectorAll("ul li span");
    if (statSpans[0]) statSpans[0].textContent = String(post.stats?.visit ?? 0);
    if (statSpans[1]) statSpans[1].textContent = String(post.stats?.upvote ?? 0);
    if (statSpans[2]) statSpans[2].textContent = `${post.stats?.comment ?? 0} 条评论`;

    return card;
  };

  const setFinishedState = () => {
    hasMore = false;
    loadBtn.disabled = true;
    loadBtn.classList.remove("cursor-pointer", "hover:border-gray-300", "hover:text-gray-900", "dark:hover:border-white/25", "dark:hover:text-white");
    loadBtn.classList.add("cursor-default", "opacity-50");
    if (labelEl) labelEl.textContent = noMoreText;
  };

  const loadMore = async () => {
    if (isLoading || !hasMore) return;
    isLoading = true;
    loadBtn.disabled = true;
    if (labelEl) labelEl.textContent = "加载中...";

    try {
      const collected: PostItem[] = [];
      let morePagesExist = true;

      while (collected.length < PAGE_SIZE && morePagesExist) {
        const res = await fetch(
          `/apis/api.content.halo.run/v1alpha1/posts?page=${currentPage}&size=${PAGE_SIZE}&sort=spec.publishTime,desc`
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as PostListResponse;
        const items = Array.isArray(data.items) ? data.items : [];

        for (const item of items) {
          const name = item.metadata?.name;
          if (name && !loadedIds.has(name)) {
            loadedIds.add(name);
            collected.push(item);
            if (collected.length >= PAGE_SIZE) break;
          }
        }

        morePagesExist = Boolean(data.hasNext) && items.length > 0;
        currentPage += 1;
      }

      if (collected.length > 0) {
        const fragment = document.createDocumentFragment();
        for (const post of collected) {
          const card = createPostCard(post);
          if (card) fragment.appendChild(card);
        }
        listEl.appendChild(fragment);
      }

      if (!morePagesExist) {
        setFinishedState();
      } else {
        loadBtn.disabled = false;
        if (labelEl) labelEl.textContent = defaultLabel;
      }
    } catch (err) {
      console.error("加载更多文章失败:", err);
      loadBtn.disabled = false;
      if (labelEl) labelEl.textContent = "加载失败，点击重试";
    } finally {
      isLoading = false;
    }
  };

  if (!hasMore) {
    setFinishedState();
    return;
  }

  loadBtn.addEventListener("click", () => void loadMore());
});
