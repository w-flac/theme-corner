// 点赞功能类
export class Upvote {
  private readonly storageKey: string;
  private readonly plural: string;
  private readonly apiEndpoint: string;
  private readonly group: string;
  private liked: string[] = [];
  private processing = false;

  constructor(
    storageKey: string,
    plural: string,
    apiEndpoint = "/apis/api.halo.run/v1alpha1/trackers/upvote",
    group = "content.halo.run"
  ) {
    this.storageKey = storageKey;
    this.plural = plural;
    this.apiEndpoint = apiEndpoint;
    this.group = group;
  }

  init(): void {
    this.liked = JSON.parse(localStorage.getItem(this.storageKey) || "[]") as string[];
    document.addEventListener("click", (e) => this.handleClick(e));
    this.liked.forEach((itemName) => this.setLikedState(itemName));
  }

  private handleClick(e: MouseEvent): void {
    const target = e.target as Element | null;
    const btn = target?.closest<HTMLButtonElement>(".upvote-btn");
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    const itemName = btn.dataset.articleName || btn.dataset.pageName || btn.dataset.momentName;
    if (!itemName) return;
    if (this.plural === "posts" && !btn.dataset.articleName) return;
    if (this.plural === "singlepages" && !btn.dataset.pageName) return;
    if (this.plural === "moments" && !btn.dataset.momentName) return;
    void this.click(itemName);
  }

  async click(itemName: string): Promise<void> {
    if (this.liked.includes(itemName) || this.processing) return;
    this.processing = true;

    try {
      const response = await fetch(this.apiEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ group: this.group, plural: this.plural, name: itemName }),
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      this.liked.push(itemName);
      localStorage.setItem(this.storageKey, JSON.stringify(this.liked));
      this.updateUI(itemName);
    } catch (err) {
      console.error("点赞失败，请重试:", err);
    } finally {
      this.processing = false;
    }
  }

  private setLikedState(itemName: string): void {
    this.updateButtonState(itemName);
  }

  private updateUI(itemName: string): void {
    document
      .querySelectorAll(
        `[data-upvote-post-name="${itemName}"], [data-upvote-page-name="${itemName}"], [data-upvote-moment-name="${itemName}"]`
      )
      .forEach((countEl) => {
        const currentCount = Number.parseInt(countEl.textContent || "0", 10) || 0;
        countEl.textContent = String(currentCount + 1);
      });
    this.updateButtonState(itemName);
  }

  private updateButtonState(itemName: string): void {
    document
      .querySelectorAll<HTMLButtonElement>(
        `.upvote-btn[data-article-name="${itemName}"], .upvote-btn[data-page-name="${itemName}"], .upvote-btn[data-moment-name="${itemName}"]`
      )
      .forEach((btn) => {
        btn.disabled = true;
        btn.classList.add("cursor-not-allowed");

        const svg = btn.querySelector("svg");
        if (svg) {
          const sizeClass = svg.classList.contains("size-3.5")
            ? "size-3.5"
            : svg.classList.contains("size-4")
              ? "size-4"
              : "size-5";
          svg.outerHTML = `<svg class="${sizeClass}" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg" fill="currentColor">
            <path d="M667.786667 117.333333C832.864 117.333333 938.666667 249.706667 938.666667 427.861333c0 138.250667-125.098667 290.506667-371.573334 461.589334a96.768 96.768 0 0 1-110.186666 0C210.432 718.368 85.333333 566.112 85.333333 427.861333 85.333333 249.706667 191.136 117.333333 356.213333 117.333333c59.616 0 100.053333 20.832 155.786667 68.096C567.744 138.176 608.170667 117.333333 667.786667 117.333333z" fill="#ed4832"/>
          </svg>`;
        }
      });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const hasArticleButton = document.querySelector("[data-article-name]");
  const hasPageButton = document.querySelector("[data-page-name]");
  const hasMomentButton = document.querySelector("[data-moment-name]");

  if (hasArticleButton) {
    new Upvote("halo.upvoted.post.names", "posts").init();
  }
  if (hasPageButton) {
    new Upvote("halo.upvoted.singlepage.names", "singlepages").init();
  }
  if (hasMomentButton) {
    new Upvote("halo.upvoted.moment.names", "moments", undefined, "moment.halo.run").init();
  }
});
