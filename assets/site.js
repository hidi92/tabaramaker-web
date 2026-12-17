// Filtros del catálogo al momento y botón de compartir. Sin dependencias.
(() => {
  const fold = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  const grid = document.querySelector("[data-grid]");
  if (grid) {
    const cards = [...grid.querySelectorAll(".card")];
    const empty = document.querySelector("[data-empty]");
    const search = document.querySelector("[data-filter-search]");
    const fromPath = location.pathname.match(/^\/catalogo\/([a-z0-9-]+)/);
    const state = { cat: fromPath ? fromPath[1] : "", tech: "" };
    const apply = () => {
      const q = fold(search?.value);
      let shown = 0;
      for (const c of cards) {
        const ok = (!state.cat || c.dataset.cat === state.cat) && (!state.tech || c.dataset.tech === state.tech) && (!q || q.split(/\s+/).every((w) => c.dataset.text.includes(w)));
        c.hidden = !ok; if (ok) shown++;
      }
      if (empty) empty.hidden = shown > 0;
      const url = new URL(location.href);
      url.pathname = state.cat ? `/catalogo/${state.cat}` : "/catalogo";
      q ? url.searchParams.set("q", search.value.trim()) : url.searchParams.delete("q");
      history.replaceState(null, "", url);
    };
    // La página sirve ya filtrada por categoría y búsqueda; se recarga la lista completa para filtrar al momento.
    if (state.cat || search?.value) {
      fetch("/catalogo").then((r) => r.text()).then((html) => {
        const doc = new DOMParser().parseFromString(html, "text/html");
        const all = doc.querySelectorAll("[data-grid] .card");
        if (!all.length) return;
        grid.replaceChildren(...[...all].map((n) => document.importNode(n, true)));
        cards.splice(0, cards.length, ...grid.querySelectorAll(".card"));
        apply();
      }).catch(() => {});
    }
    document.querySelectorAll("[data-filter-group]").forEach((group) => {
      const key = group.dataset.filterGroup;
      group.addEventListener("click", (e) => {
        const chip = e.target.closest(".chip"); if (!chip || chip.classList.contains("chip-season")) return;
        e.preventDefault();
        state[key] = chip.dataset.value || "";
        group.querySelectorAll(".chip").forEach((c) => c.classList.toggle("on", c === chip));
        if (key === "cat") { const h = document.querySelector(".page-head h1"); if (h) h.textContent = chip.dataset.value ? (chip.dataset.title || `${chip.textContent} personalizados`) : "Catálogo de regalos personalizados"; }
        apply();
      });
    });
    search?.addEventListener("input", apply);
    search?.closest("form")?.addEventListener("submit", (e) => { e.preventDefault(); apply(); });
  }

  // Galería de fotos del producto
  document.querySelectorAll("[data-gallery]").forEach((g) => {
    const main = g.querySelector("[data-main]");
    g.addEventListener("click", (e) => {
      const t = e.target.closest(".thumb"); if (!t || !main) return;
      main.src = t.dataset.src; main.alt = t.dataset.alt || main.alt;
      g.querySelectorAll(".thumb").forEach((x) => x.classList.toggle("on", x === t));
    });
  });

  const toast = (text) => {
    const t = document.createElement("div"); t.className = "toast"; t.textContent = text; t.setAttribute("role", "status");
    document.body.append(t); setTimeout(() => t.remove(), 2200);
  };
  document.querySelectorAll("[data-share]").forEach((b) => b.addEventListener("click", async () => {
    const data = { title: b.dataset.title, url: b.dataset.url || location.href };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(data.url); toast("Enlace copiado"); }
    } catch (e) { if (e?.name !== "AbortError") toast("No se pudo compartir"); }
  }));
})();
