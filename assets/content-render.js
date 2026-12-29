/* Hueseen · 后台发布内容前台渲染（趋势与笔记 / 常见问题） */
(function () {
  "use strict";

  function lang() {
    return document.documentElement.getAttribute("data-lang") === "zh" ? "zh" : "en";
  }
  function pick(item, zhKey, enKey) {
    return (item && (lang() === "zh" ? item[zhKey] : item[enKey])) || "";
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function nl2p(s) {
    return String(s || "").split(/\n\s*\n/).map(function (p) {
      return "<p>" + esc(p).replace(/\n/g, "<br>") + "</p>";
    }).join("");
  }

  var PALETTES = {
    lip: ["#a8445f", "#c62b3f", "#a8442f", "#c98a86", "#7d2b48"],
    eye: ["#8a7266", "#d8b47a", "#c5836c", "#8e3554", "#c99a3f"],
    base: ["#f0dcc4", "#f2dfc8", "#e2c3a4", "#c69a74", "#8b5d3f"]
  };
  function paletteOf(item) {
    var cat = (item.cat || "") + " " + (item.cat_en || "");
    if (/唇|lip/i.test(cat)) return PALETTES.lip;
    if (/眼|eye/i.test(cat)) return PALETTES.eye;
    return PALETTES.base;
  }
  function defaultArt(item) {
    var colors = paletteOf(item);
    var bars = colors.map(function (c, i) {
      return '<rect x="' + (i * 81 - 1) + '" y="42" width="74" height="146" rx="6" fill="' + c + '"/>'
        + '<rect x="' + (i * 81 - 1) + '" y="42" width="74" height="4" rx="2" fill="#fff" fill-opacity=".22"/>'
        + '<rect x="' + (i * 81 - 1) + '" y="184" width="74" height="4" rx="2" fill="#000" fill-opacity=".12"/>';
    }).join("");
    return '<svg viewBox="0 0 400 230" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Article cover">'
      + '<rect width="400" height="230" fill="#fbf7f4"/>' + bars + '</svg>';
  }

  /* ---------------- 文章阅读弹窗 ---------------- */
  var modal = null;
  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement("div");
    modal.className = "fmodal";
    modal.id = "customArticleModal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.innerHTML = '<div class="fmodal-card" style="max-width:640px;text-align:left">'
      + '<button class="fmodal-close" type="button" aria-label="Close">×</button>'
      + '<div class="kicker" style="margin-bottom:8px"></div>'
      + '<h3 style="margin-bottom:10px"></h3>'
      + '<div class="am-meta" style="font-size:12px;color:#6e6e73;margin-bottom:18px"></div>'
      + '<div class="am-body" style="font-size:15px;line-height:1.9;color:#424245;max-height:54vh;overflow:auto;text-align:left"></div>'
      + '</div>';
    document.body.appendChild(modal);
    modal.querySelector(".fmodal-close").addEventListener("click", function () {
      modal.classList.remove("open");
    });
    modal.addEventListener("click", function (e) {
      if (e.target === modal) modal.classList.remove("open");
    });
    return modal;
  }
  function openArticle(item) {
    var m = ensureModal();
    m.querySelector(".kicker").textContent = pick(item, "cat", "cat_en");
    m.querySelector("h3").textContent = pick(item, "title_zh", "title_en");
    m.querySelector(".am-meta").textContent = item.date || "";
    m.querySelector(".am-body").innerHTML = nl2p(pick(item, "body_zh", "body_en") || pick(item, "summary_zh", "summary_en"));
    m.classList.add("open");
  }

  /* ---------------- 趋势与笔记卡片 ---------------- */
  function renderTrends() {
    var box = document.querySelector(".articles");
    if (!box) return;
    Array.prototype.slice.call(box.querySelectorAll("[data-custom-trend]")).forEach(function (n) { n.remove(); });
    var list = window.HS_TRENDS || [];
    if (!Array.isArray(list) || !list.length) return;
    var readLabel = lang() === "zh" ? "阅读" : "Read";
    var arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
    list.forEach(function (item) {
      var card = document.createElement("div");
      card.className = "article";
      card.setAttribute("data-custom-trend", item.id || "");
      var art = item.cover
        ? '<img class="pimg" src="' + esc(item.cover) + '" alt="' + esc(pick(item, "title_zh", "title_en")) + '" loading="lazy" decoding="async">'
        : defaultArt(item);
      card.innerHTML = '<div class="a-art">' + art + '</div>'
        + '<div class="a-body"><div class="a-meta">' + esc(pick(item, "cat", "cat_en")) + '</div>'
        + '<h3>' + esc(pick(item, "title_zh", "title_en")) + '</h3>'
        + '<p>' + esc(pick(item, "summary_zh", "summary_en")) + '</p>'
        + '<button class="btn-link" type="button" style="margin-top:14px">' + readLabel + ' ' + arrow + '</button></div>';
      card.querySelector(".btn-link").addEventListener("click", function () { openArticle(item); });
      box.appendChild(card);
    });
  }

  /* ---------------- 常见问题 ---------------- */
  function renderFaqs() {
    var wrap = document.getElementById("customFaqGroup");
    var box = document.getElementById("customFaqs");
    if (!wrap || !box) return;
    box.innerHTML = "";
    var list = window.HS_FAQS || [];
    if (!Array.isArray(list) || !list.length) { wrap.hidden = true; return; }
    wrap.hidden = false;
    wrap.querySelector("h3").textContent = lang() === "zh" ? "更多问题" : "More questions";
    list.forEach(function (item, i) {
      var d = document.createElement("details");
      if (i === 0) d.open = true;
      d.innerHTML = "<summary>" + esc(pick(item, "q_zh", "q_en")) + "</summary>"
        + "<p>" + esc(pick(item, "a_zh", "a_en")).replace(/\n/g, "<br>") + "</p>";
      box.appendChild(d);
    });
  }

  function renderAll() { renderTrends(); renderFaqs(); }
  renderAll();
  document.addEventListener("langchange", renderAll);
})();
