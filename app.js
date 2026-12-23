(() => {
  const { i18n, projects } = window.PORTFOLIO_DATA;

  const state = {
    lang: "en",
    theme: "paper",
    filter: "all",
    search: "",
    view: "cards",
    activeProjectId: null
  };

  const els = {
    html: document.documentElement,
    featuredGrid: document.getElementById("featuredGrid"),
    filterTabs: document.getElementById("filterTabs"),
    catalogContainer: document.getElementById("catalogContainer"),
    emptyState: document.getElementById("emptyState"),
    repoSearch: document.getElementById("repoSearch"),
    themeToggle: document.getElementById("themeToggle"),
    themeLabel: document.getElementById("themeLabel"),
    heroCopyEmail: document.getElementById("heroCopyEmail"),
    footerCopyEmail: document.getElementById("footerCopyEmail"),
    modal: document.getElementById("projectModal"),
    modalClose: document.getElementById("modalClose"),
    modalMeta: document.getElementById("modalMeta"),
    modalTitle: document.getElementById("modalTitle"),
    modalMediaWrap: document.getElementById("modalMediaWrap"),
    modalImage: document.getElementById("modalImage"),
    modalSummary: document.getElementById("modalSummary"),
    modalHighlights: document.getElementById("modalHighlights"),
    modalTags: document.getElementById("modalTags"),
    modalLinks: document.getElementById("modalLinks"),
    toast: document.getElementById("toast")
  };

  let toastTimer = null;

  function initPreferences() {
    const params = new URLSearchParams(window.location.search);
    const urlLang = params.get("lang");
    const savedLang = localStorage.getItem("portfolio_lang");
    if (urlLang === "bn" || urlLang === "en") {
      state.lang = urlLang;
    } else if (savedLang === "bn" || savedLang === "en") {
      state.lang = savedLang;
    } else {
      state.lang = "en";
    }

    const savedTheme = localStorage.getItem("portfolio_theme");
    if (savedTheme === "ink" || savedTheme === "paper") {
      state.theme = savedTheme;
    }
  }

  function t() {
    return i18n[state.lang];
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function applyTheme() {
    els.html.setAttribute("data-theme", state.theme);
    const dict = t();
    els.themeLabel.textContent = state.theme === "paper" ? dict.themeToInk : dict.themeToPaper;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", state.theme === "paper" ? "#F6F3EC" : "#121210");
    }
  }

  function applyStaticTranslations() {
    const dict = t();
    els.html.setAttribute("lang", state.lang);
    document.title = dict.pageTitle;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute("content", dict.pageDescription);

    document.querySelectorAll("[data-i18n]").forEach((node) => {
      const key = node.getAttribute("data-i18n");
      if (dict[key] !== undefined) {
        node.textContent = dict[key];
      }
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach((node) => {
      const key = node.getAttribute("data-i18n-placeholder");
      if (dict[key] !== undefined) {
        node.setAttribute("placeholder", dict[key]);
      }
    });

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      const active = btn.dataset.lang === state.lang;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    applyTheme();
  }

  function buildMediaBlock(project, title) {
    if (!project.image) {
      return `<div class="card-media"><div class="card-media-fallback">${escapeHtml(project.slug)}</div></div>`;
    }
    return `
      <div class="card-media">
        <img src="${escapeHtml(project.image)}" alt="${escapeHtml(title)}" loading="lazy"
          onerror="this.parentElement.innerHTML='<div class=&quot;card-media-fallback&quot;>${escapeHtml(project.slug)}</div>'" />
      </div>`;
  }

  function renderFeatured() {
    const dict = t();
    const featured = projects.filter((p) => p.featured);
    els.featuredGrid.innerHTML = featured
      .map((project, index) => {
        const copy = project[state.lang];
        const num = String(index + 1).padStart(2, "0");
        const tagsHtml = project.stack
          .slice(0, 5)
          .map((item) => `<span class="tech-tag">${escapeHtml(item)}</span>`)
          .join("");

        return `
          <article class="featured-card ${project.lead ? "is-lead" : ""}">
            ${buildMediaBlock(project, copy.title)}
            <div class="card-body">
              <div class="card-top">
                <span class="card-num">${num} / ${escapeHtml(project.slug)}</span>
                <span class="pill ${project.liveBadge ? "pill-live" : ""}">${escapeHtml(copy.badge)}</span>
              </div>
              <h3 class="card-title">${escapeHtml(copy.title)}</h3>
              <p class="card-subtitle">${escapeHtml(copy.subtitle)}</p>
              <p class="card-desc">${escapeHtml(copy.summary)}</p>
              <div class="tag-row">${tagsHtml}</div>
              <div class="card-actions">
                <a href="${escapeHtml(project.primaryUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">${escapeHtml(copy.primaryLabel)}</a>
                <a href="${escapeHtml(project.repoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">${escapeHtml(dict.btnSource)}</a>
                <button type="button" class="btn btn-ghost btn-sm" data-open-modal="${escapeHtml(project.id)}">${escapeHtml(dict.btnDetails)}</button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function getCategoryCount(catKey) {
    if (catKey === "all") return projects.length;
    return projects.filter((p) => p.category === catKey).length;
  }

  function renderFilterTabs() {
    const dict = t();
    const order = ["all", "mobile", "web", "academic", "utilities"];
    els.filterTabs.innerHTML = order
      .map((key) => {
        const count = getCategoryCount(key);
        const active = state.filter === key;
        return `
          <button type="button" class="filter-btn ${active ? "is-active" : ""}" data-filter="${key}" role="tab" aria-selected="${active}">
            ${escapeHtml(dict.categories[key])} (${count})
          </button>`;
      })
      .join("");
  }

  function getFilteredProjects() {
    const query = state.search.trim().toLowerCase();
    return projects.filter((p) => {
      if (state.filter !== "all" && p.category !== state.filter) return false;
      if (!query) return true;
      const copy = p[state.lang];
      const haystack = [
        p.slug,
        copy.title,
        copy.subtitle,
        copy.summary,
        ...p.stack,
        ...copy.highlights
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }

  function renderCatalog() {
    const dict = t();
    const list = getFilteredProjects();
    els.emptyState.classList.toggle("hidden", list.length > 0);

    if (list.length === 0) {
      els.catalogContainer.innerHTML = "";
      return;
    }

    if (state.view === "index") {
      els.catalogContainer.className = "catalog-index";
      const rows = list
        .map((p, idx) => {
          const copy = p[state.lang];
          const catLabel = dict.categories[p.category];
          return `
            <tr>
              <td class="mono-tag">${String(idx + 1).padStart(2, "0")}</td>
              <td>
                <strong>${escapeHtml(copy.title)}</strong>
                <div class="repo-slug">${escapeHtml(p.slug)}</div>
                <div class="card-desc">${escapeHtml(copy.subtitle)}</div>
              </td>
              <td><span class="pill">${escapeHtml(catLabel)}</span></td>
              <td>${p.stack.slice(0, 4).map((s) => `<span class="tech-tag">${escapeHtml(s)}</span>`).join(" ")}</td>
              <td>
                <div class="card-actions" style="border-top:none;padding-top:0;">
                  <button type="button" class="btn btn-secondary btn-sm" data-open-modal="${escapeHtml(p.id)}">${escapeHtml(dict.btnDetails)}</button>
                  <a href="${escapeHtml(p.repoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm">${escapeHtml(dict.btnSource)}</a>
                </div>
              </td>
            </tr>`;
        })
        .join("");

      els.catalogContainer.innerHTML = `
        <table class="index-table">
          <thead>
            <tr>
              <th>${escapeHtml(dict.thIndex)}</th>
              <th>${escapeHtml(dict.thProject)}</th>
              <th>${escapeHtml(dict.thCategory)}</th>
              <th>${escapeHtml(dict.thStack)}</th>
              <th>${escapeHtml(dict.thAction)}</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>`;
      return;
    }

    els.catalogContainer.className = "catalog-cards";
    els.catalogContainer.innerHTML = list
      .map((p) => {
        const copy = p[state.lang];
        const catLabel = dict.categories[p.category];
        const tagsHtml = p.stack
          .slice(0, 4)
          .map((item) => `<span class="tech-tag">${escapeHtml(item)}</span>`)
          .join("");

        return `
          <article class="repo-card">
            <div class="card-top">
              <span class="repo-slug">${escapeHtml(p.slug)}</span>
              <span class="pill ${p.liveBadge ? "pill-live" : ""}">${escapeHtml(copy.badge)}</span>
            </div>
            <h3>${escapeHtml(copy.title)}</h3>
            <p class="card-subtitle">${escapeHtml(catLabel)} · ${escapeHtml(copy.subtitle)}</p>
            <p class="card-desc">${escapeHtml(copy.summary)}</p>
            <div class="tag-row">${tagsHtml}</div>
            <div class="card-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-open-modal="${escapeHtml(p.id)}">${escapeHtml(dict.btnDetails)}</button>
              <a href="${escapeHtml(p.repoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm">${escapeHtml(dict.btnSource)}</a>
            </div>
          </article>`;
      })
      .join("");
  }

  function openModal(projectId) {
    const project = projects.find((p) => p.id === projectId);
    if (!project) return;
    state.activeProjectId = projectId;

    const dict = t();
    const copy = project[state.lang];

    els.modalMeta.textContent = `${dict.categories[project.category]} · ${project.slug}`;
    els.modalTitle.textContent = `${copy.title} — ${copy.subtitle}`;
    els.modalSummary.textContent = copy.summary;

    if (project.image) {
      els.modalImage.src = project.image;
      els.modalImage.alt = copy.title;
      els.modalMediaWrap.classList.remove("hidden");
    } else {
      els.modalMediaWrap.classList.add("hidden");
      els.modalImage.removeAttribute("src");
    }

    els.modalHighlights.innerHTML = copy.highlights
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join("");

    els.modalTags.innerHTML = project.stack
      .map((item) => `<span class="tech-tag">${escapeHtml(item)}</span>`)
      .join("");

    const links = [];
    if (project.primaryUrl && project.primaryUrl !== project.repoUrl) {
      links.push(`<a href="${escapeHtml(project.primaryUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">${escapeHtml(copy.primaryLabel)}</a>`);
    }
    links.push(`<a href="${escapeHtml(project.repoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">${escapeHtml(dict.btnSource)}</a>`);
    if (project.releaseUrl && project.releaseUrl !== project.primaryUrl) {
      links.push(`<a href="${escapeHtml(project.releaseUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost">${escapeHtml(dict.btnRelease)}</a>`);
    }
    els.modalLinks.innerHTML = links.join("");

    els.modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    els.modalClose.focus();
  }

  function closeModal() {
    state.activeProjectId = null;
    els.modal.classList.add("hidden");
    document.body.style.overflow = "";
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.add("hidden");
    }, 2400);
  }

  function copyEmail() {
    const email = "sobuj.here.420@gmail.com";
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(email).then(() => showToast(t().emailCopied));
    } else {
      showToast(email);
    }
  }

  function renderAll() {
    applyStaticTranslations();
    renderFeatured();
    renderFilterTabs();
    renderCatalog();
    if (state.activeProjectId) {
      openModal(state.activeProjectId);
    }
  }

  function bindEvents() {
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextLang = btn.dataset.lang;
        if (nextLang === state.lang) return;
        state.lang = nextLang;
        localStorage.setItem("portfolio_lang", nextLang);
        renderAll();
      });
    });

    els.themeToggle.addEventListener("click", () => {
      state.theme = state.theme === "paper" ? "ink" : "paper";
      localStorage.setItem("portfolio_theme", state.theme);
      applyTheme();
    });

    els.filterTabs.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-filter]");
      if (!btn) return;
      state.filter = btn.dataset.filter;
      renderFilterTabs();
      renderCatalog();
    });

    els.repoSearch.addEventListener("input", (e) => {
      state.search = e.target.value;
      renderCatalog();
    });

    document.querySelectorAll(".view-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.view = btn.dataset.view;
        document.querySelectorAll(".view-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
        renderCatalog();
      });
    });

    document.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-open-modal]");
      if (trigger) {
        openModal(trigger.dataset.openModal);
      }
    });

    els.modalClose.addEventListener("click", closeModal);
    els.modal.addEventListener("click", (e) => {
      if (e.target === els.modal) closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && state.activeProjectId) closeModal();
    });

    els.heroCopyEmail.addEventListener("click", copyEmail);
    els.footerCopyEmail.addEventListener("click", copyEmail);
  }

  initPreferences();
  bindEvents();
  renderAll();
})();
