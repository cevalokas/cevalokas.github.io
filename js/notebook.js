(() => {
  "use strict";
  const toggle = document.getElementById("theme-toggle");
  if (toggle) {
    const sync = () => {
      const dark = document.documentElement.dataset.theme === "dark";
      toggle.setAttribute("aria-pressed", String(dark));
      toggle.textContent = dark ? "浅色" : "深色";
      toggle.setAttribute("aria-label", dark ? "切换为浅色模式" : "切换为深色模式");
    };
    toggle.hidden = false;
    sync();
    toggle.addEventListener("click", () => {
      const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = theme;
      try { localStorage.setItem("theme", theme); } catch (_) {}
      sync();
    });
  }
  document.querySelectorAll(".prose table").forEach(table => {
    const wrapper = document.createElement("div");
    wrapper.className = "table-scroll";
    wrapper.tabIndex = 0;
    wrapper.setAttribute("role", "region");
    wrapper.setAttribute("aria-label", "表格，可横向滚动");
    table.before(wrapper);
    wrapper.append(table);
  });
  document.querySelectorAll(".prose img").forEach(img => {
    img.loading = "lazy";
    img.decoding = "async";
  });

  const input = document.getElementById("search-input");
  if (!input) return;
  const results = document.getElementById("search-results");
  const status = document.getElementById("search-status");
  const form = input.closest("form");
  let indexPromise;
  let generation = 0;
  let timer;
  const loadIndex = () => {
    if (!indexPromise) {
      indexPromise = fetch(results.dataset.index).then(response => {
        if (!response.ok) throw new Error("Search index unavailable");
        return response.json();
      }).catch(error => { indexPromise = undefined; throw error; });
    }
    return indexPromise;
  };
  const run = async () => {
    const current = ++generation;
    const query = input.value.trim();
    results.replaceChildren();
    if (!query) { status.textContent = "输入关键词开始搜索。"; return; }
    status.textContent = "正在搜索…";
    try {
      const index = await loadIndex();
      if (current !== generation) return;
      const terms = query.toLocaleLowerCase().split(/\s+/);
      const matches = index.map(post => {
        const title = post.title.toLocaleLowerCase();
        const tags = post.tags.toLocaleLowerCase();
        const text = post.text.toLocaleLowerCase();
        const haystack = title + " " + tags + " " + text;
        if (!terms.every(term => haystack.includes(term))) return null;
        const score = terms.reduce((total, term) => total + (title.includes(term) ? 5 : 0) + (tags.includes(term) ? 2 : 0), 0);
        return { post, score, position: text.indexOf(terms[0]) };
      }).filter(Boolean).sort((a, b) => b.score - a.score || b.post.date.localeCompare(a.post.date));
      status.textContent = matches.length ? "找到 " + matches.length + " 篇文章。" : "没有找到相关文章，试试更短的关键词或主题名称。";
      for (const { post, position } of matches) {
        const item = document.createElement("li");
        const heading = document.createElement("h2");
        const link = document.createElement("a");
        link.href = post.url;
        link.textContent = post.title;
        heading.append(link);
        const meta = document.createElement("small");
        meta.textContent = post.date + " · " + post.tags;
        const excerpt = document.createElement("p");
        const start = Math.max(0, position - 35);
        excerpt.textContent = (start ? "…" : "") + post.text.slice(start, start + 150) + (post.text.length > start + 150 ? "…" : "");
        item.append(heading, meta, excerpt);
        results.append(item);
      }
    } catch (_) {
      if (current === generation) status.textContent = "搜索暂时不可用，请重试，或通过文章归档和主题索引浏览。";
    }
  };
  input.value = new URLSearchParams(location.search).get("q") || "";
  input.addEventListener("input", () => {
    ++generation;
    clearTimeout(timer);
    timer = setTimeout(run, 200);
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    clearTimeout(timer);
    const url = new URL(location.href);
    if (input.value.trim()) url.searchParams.set("q", input.value.trim());
    else url.searchParams.delete("q");
    history.replaceState(null, "", url);
    run();
  });
  if (input.value) run();
})();
