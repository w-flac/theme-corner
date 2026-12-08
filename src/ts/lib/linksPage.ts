interface CaptchaResponse {
  challengeId: string;
  image: string;
  expiresInSeconds?: number;
}

interface ProblemDetail {
  detail?: string;
  title?: string;
}

document.addEventListener("DOMContentLoaded", () => {
  initLinkApplication();
});

function initLinkApplication(): void {
  const toggleBtn = document.getElementById("link-apply-toggle");
  const modal = document.getElementById("link-apply-modal");
  const closeBtn = document.getElementById("link-apply-close");
  const cancelBtn = document.getElementById("link-apply-cancel");
  const form = document.getElementById("link-apply-form") as HTMLFormElement | null;
  const captchaImg = document.getElementById("link-apply-captcha") as HTMLImageElement | null;
  const captchaRefreshBtn = document.getElementById("link-apply-captcha-refresh");
  const submitBtn = document.getElementById("link-apply-submit") as HTMLButtonElement | null;
  const resultEl = document.getElementById("link-apply-result");

  if (!toggleBtn || !modal || !form || !captchaImg || !submitBtn || !resultEl) return;

  let challengeId = "";
  let isSubmitting = false;

  const setResult = (message: string, isError: boolean) => {
    resultEl.textContent = message;
    resultEl.classList.remove("hidden", "text-emerald-600", "dark:text-emerald-400", "text-rose-600", "dark:text-rose-400");
    if (!message) {
      resultEl.classList.add("hidden");
      return;
    }
    if (isError) {
      resultEl.classList.add("text-rose-600", "dark:text-rose-400");
    } else {
      resultEl.classList.add("text-emerald-600", "dark:text-emerald-400");
    }
  };

  const loadCaptcha = async () => {
    try {
      const res = await fetch("/apis/api.link.halo.run/v1alpha1/link-applications/captcha", {
        method: "POST",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as CaptchaResponse;
      challengeId = data.challengeId || "";
      if (data.image) {
        captchaImg.src = data.image;
      }
    } catch {
      challengeId = "";
      setResult("验证码加载失败，请点击图片重试", true);
    }
  };

  const openModal = () => {
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    if (!challengeId) {
      void loadCaptcha();
    }
  };

  const closeModal = () => {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
  };

  toggleBtn.addEventListener("click", openModal);
  closeBtn?.addEventListener("click", closeModal);
  cancelBtn?.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.classList.contains("hidden")) {
      closeModal();
    }
  });

  captchaImg.addEventListener("click", () => void loadCaptcha());
  captchaRefreshBtn?.addEventListener("click", () => void loadCaptcha());

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const formData = new FormData(form);
    const url = String(formData.get("url") || "").trim();
    const displayName = String(formData.get("displayName") || "").trim();
    const logo = String(formData.get("logo") || "").trim();
    const description = String(formData.get("description") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const backlink = String(formData.get("backlink") || "").trim();
    const feedUrlsRaw = String(formData.get("feedUrls") || "").trim();
    const captchaCode = String(formData.get("captchaCode") || "").trim();

    if (!challengeId) {
      setResult("请先获取验证码", true);
      await loadCaptcha();
      return;
    }

    const feedUrls = feedUrlsRaw
      ? feedUrlsRaw
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean)
      : [];

    const payload: Record<string, unknown> = {
      url,
      displayName,
      challengeId,
      captchaCode,
    };
    if (logo) payload.logo = logo;
    if (description) payload.description = description;
    if (email) payload.email = email;
    if (backlink) payload.backlink = backlink;
    if (feedUrls.length > 0) payload.feedUrls = feedUrls;

    isSubmitting = true;
    submitBtn.disabled = true;
    submitBtn.textContent = "提交中...";
    setResult("", false);

    try {
      const res = await fetch("/apis/api.link.halo.run/v1alpha1/link-applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.status === 201 || res.ok) {
        form.reset();
        setResult("申请已提交，请等待站长审核。", false);
        await loadCaptcha();
        return;
      }

      let errMsg = "提交失败，请检查输入后重试";
      try {
        const problem = (await res.json()) as ProblemDetail;
        errMsg = problem.detail || problem.title || errMsg;
      } catch {
        // ignore parse failure
      }
      setResult(errMsg, true);
      await loadCaptcha();
    } catch {
      setResult("网络异常，请稍后重试", true);
      await loadCaptcha();
    } finally {
      isSubmitting = false;
      submitBtn.disabled = false;
      submitBtn.textContent = "提交申请";
    }
  });
}
