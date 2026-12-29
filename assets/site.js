/* Hueseen · site interactions */
(function () {
  "use strict";

  var docEl = document.documentElement;

  /* ---------------- language ---------------- */
  function currentLang() {
    return docEl.getAttribute("data-lang") === "zh" ? "zh" : "en";
  }

  function applyLang(lang) {
    docEl.setAttribute("lang", lang === "zh" ? "zh-CN" : "en");
    docEl.setAttribute("data-lang", lang);
    document.querySelectorAll("[data-zh]").forEach(function (el) {
      if (!el.hasAttribute("data-en")) {
        el.setAttribute("data-en", el.innerHTML);
      }
      var next = lang === "zh" ? el.getAttribute("data-zh") : el.getAttribute("data-en");
      if (next !== null) el.innerHTML = next;
    });
    document.querySelectorAll("img[data-zh-alt]").forEach(function (img) {
      if (!img.hasAttribute("data-en-alt")) {
        img.setAttribute("data-en-alt", img.getAttribute("alt") || "");
      }
      img.setAttribute("alt", lang === "zh" ? img.getAttribute("data-zh-alt") : img.getAttribute("data-en-alt"));
    });
    document.querySelectorAll("[data-setlang]").forEach(function (b) {
      b.classList.toggle("on", b.getAttribute("data-setlang") === lang);
    });
    try { localStorage.setItem("hs-lang", lang); } catch (e) {}
    document.dispatchEvent(new CustomEvent("langchange", { detail: { lang: lang } }));
  }

  document.querySelectorAll("[data-setlang]").forEach(function (b) {
    b.addEventListener("click", function (e) {
      e.preventDefault();
      applyLang(b.getAttribute("data-setlang"));
    });
  });

  /* ---------------- drawer ---------------- */
  var drawer = document.getElementById("drawer");
  document.querySelectorAll("[data-drawer]").forEach(function (b) {
    b.addEventListener("click", function () { if (drawer) drawer.classList.add("open"); });
  });
  document.querySelectorAll("[data-drawer-close]").forEach(function (b) {
    b.addEventListener("click", function () { if (drawer) drawer.classList.remove("open"); });
  });
  if (drawer) {
    drawer.addEventListener("click", function (e) {
      if (e.target === drawer) drawer.classList.remove("open");
    });
  }

  /* ---------------- more menu ---------------- */
  var moreBtn = document.querySelector("[data-more]");
  var moreMenu = document.getElementById("moreMenu");
  if (moreBtn && moreMenu) {
    moreBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      moreMenu.classList.toggle("open");
    });
    document.addEventListener("click", function (e) {
      if (!moreMenu.contains(e.target) && e.target !== moreBtn) moreMenu.classList.remove("open");
    });
  }

  /* ---------------- tabs ---------------- */
  document.querySelectorAll("[data-tabs]").forEach(function (nav) {
    nav.querySelectorAll("[data-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-tab");
        var scope = nav.closest("section") || document;
        nav.querySelectorAll("[data-tab]").forEach(function (b) { b.classList.toggle("on", b === btn); });
        scope.querySelectorAll("[data-panel]").forEach(function (p) {
          p.classList.toggle("on", p.getAttribute("data-panel") === key);
        });
      });
    });
  });

  /* ---------------- home: mark preview ---------------- */
  var markInput = document.getElementById("markInput");
  var stageMark = document.getElementById("stageMark");
  var stage = document.querySelector(".stage-art");

  function syncMark() {
    var v = (markInput && markInput.value.trim()) || "YOUR MARK";
    var label = v.toUpperCase();
    if (stageMark) stageMark.textContent = label;
    if (stage) {
      stage.querySelectorAll(".stage-mk").forEach(function (el) {
        el.textContent = label;
        var n = Math.max(label.length, 4);
        var cat = (el.closest("[data-stage]") || {}).getAttribute
          ? el.closest("[data-stage]").getAttribute("data-stage") : "lip";
        // 三品类均为正对镜头的平整面；字号按 .stage-zoom 放大倍数折算，保持视觉大小
        var base = cat === "lip" ? 5.3 : (cat === "eye" ? 6.9 : 7.8);
        if (cat === "lip") {
          el.style.fontSize = (n > 10 ? Math.max(base * 10 / n, base * 0.55) : base).toFixed(1) + "px";
        } else {
          // 单行：正常长度保持基准字号，超长时缩小避免超出盖面宽度
          el.style.fontSize = (n > 10 ? Math.max(base * 10 / n, base * 0.6) : base).toFixed(1) + "px";
        }
      });
      stage.querySelectorAll("text.mk").forEach(function (t) {
        t.textContent = label;
        var n = Math.max(label.length, 4);
        var base = parseFloat(t.getAttribute("data-base") || t.getAttribute("font-size") || 9);
        if (!t.getAttribute("data-base")) t.setAttribute("data-base", base);
        if (n > 10) {
          t.setAttribute("font-size", Math.max(base * 10 / n, base * 0.5).toFixed(1));
          t.setAttribute("letter-spacing", (base * 0.14).toFixed(1));
        } else {
          t.setAttribute("font-size", base);
          t.setAttribute("letter-spacing", (base * 0.26).toFixed(1));
        }
      });
    }
  }
  if (markInput) {
    markInput.addEventListener("input", syncMark);
    syncMark();
  }

  var shadeDot = document.getElementById("shadeDot");
  var shadeName = document.getElementById("shadeName");
  function syncShadeLabel(sw) {
    if (!sw) return;
    var a = sw.getAttribute("data-a") || "#d4677a";
    if (shadeDot) shadeDot.style.background = a;
    if (shadeName) {
      var zh = sw.getAttribute("data-zhname"), en = sw.getAttribute("data-enname");
      shadeName.textContent = currentLang() === "zh" ? (zh || en) : (en || zh);
    }
    // 切换对应品类的真实色号成品图（WebP，已预加载；淡出→加载完成→淡入）
    var set = sw.closest("[data-swatch]");
    var cat = set ? set.getAttribute("data-swatch") : null;
    var idx = sw.getAttribute("data-idx");
    if (cat && idx !== null) {
      var item = document.querySelector('[data-stage="' + cat + '"]');
      if (item) {
        var img = item.querySelector(".pimg");
        var base = item.getAttribute("data-base");
        if (img && base) {
          var dir = img.getAttribute("src").replace(/[^/]*$/, "");
          swapStageImage(img, dir + base + "-" + idx + ".webp");
        }
      }
    }
  }
  // 换图：同一张不重复请求；切换期间轻微淡出，加载完成（多数直接命中缓存）后淡入
  function swapStageImage(img, src) {
    if (!img || img.getAttribute("src") === src) return;
    img.classList.add("swapping");
    var done = function () { img.classList.remove("swapping"); };
    img.addEventListener("load", done, { once: true });
    img.addEventListener("error", done, { once: true });
    img.setAttribute("src", src);
  }
  // 页面空闲时预加载全部 15 张色号舞台图（WebP 合计约 0.6MB），之后点色号即点即换
  (function preloadStageImages() {
    var run = function () {
      if (!document.querySelector(".stage-art")) return;
      var s = document.querySelector('script[src*="assets/site.js"]');
      var dir = s ? s.src.replace(/site\.js.*$/, "") + "img/" : "assets/img/";
      ["lip", "eye", "base"].forEach(function (cat) {
        for (var i = 0; i < 5; i++) { var im = new Image(); im.src = dir + "stage-" + cat + "-" + i + ".webp"; }
      });
    };
    if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 2500 });
    else window.addEventListener("load", function () { setTimeout(run, 600); });
  })();
  // 切换品类时同步该品类当前选中色号
  function activeShadeOf(cat) {
    var set = document.querySelector('[data-swatch="' + cat + '"]');
    return set ? set.querySelector(".sw.on") : null;
  }

  document.querySelectorAll("[data-pcat]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var cat = btn.getAttribute("data-pcat");
      document.querySelectorAll("[data-pcat]").forEach(function (b) { b.classList.toggle("on", b === btn); });
      document.querySelectorAll("[data-stage]").forEach(function (s) {
        s.classList.toggle("on", s.getAttribute("data-stage") === cat);
      });
      document.querySelectorAll("[data-swatch]").forEach(function (s) {
        s.classList.toggle("on", s.getAttribute("data-swatch") === cat);
      });
      syncMark();
      syncShadeLabel(activeShadeOf(cat));
    });
  });

  function paintShade(sw) {
    var cat = sw.closest("[data-swatch]").getAttribute("data-swatch");
    var item = document.querySelector('[data-stage="' + cat + '"]');
    if (!item) return;
    var a = sw.getAttribute("data-a"), b = sw.getAttribute("data-b");
    item.style.setProperty("--shade", a);
    item.querySelectorAll("[data-shade-a]").forEach(function (s) { s.setAttribute("stop-color", a); });
    item.querySelectorAll("[data-shade-b]").forEach(function (s) { s.setAttribute("stop-color", b); });
    sw.closest(".swatch-set").querySelectorAll(".sw").forEach(function (x) {
      x.classList.toggle("on", x === sw);
    });
    syncShadeLabel(sw);
  }
  document.querySelectorAll(".swatch-set .sw").forEach(function (sw) {
    sw.addEventListener("click", function () { paintShade(sw); });
  });
  // 语言切换时同步色号名（取当前品类的选中色号）
  document.addEventListener("langchange", function () {
    var catBtn = document.querySelector("[data-pcat].on");
    var cat = catBtn ? catBtn.getAttribute("data-pcat") : "lip";
    syncShadeLabel(activeShadeOf(cat));
  });
  syncShadeLabel(activeShadeOf("lip"));

  /* ---------------- home: kit panel ---------------- */
  document.querySelectorAll("[data-kit]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var cat = btn.getAttribute("data-kit");
      document.querySelectorAll("[data-kit]").forEach(function (b) { b.classList.toggle("on", b === btn); });
      document.querySelectorAll("[data-kit-result]").forEach(function (r) {
        r.classList.toggle("show", r.getAttribute("data-kit-result") === cat);
      });
    });
  });

  /* ---------------- gallery ---------------- */
  document.querySelectorAll("[data-slide]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var i = btn.getAttribute("data-slide");
      var gal = btn.closest(".gallery");
      if (!gal) return;
      gal.querySelectorAll("[data-slide]").forEach(function (b) { b.classList.toggle("on", b === btn); });
      gal.querySelectorAll(".g-slide").forEach(function (s, idx) {
        s.classList.toggle("on", String(idx) === i);
      });
    });
  });

  /* ---------------- lead form ---------------- */
  document.querySelectorAll("[data-lead]").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = form.querySelector('input[type="email"]');
      var ok = form.querySelector(".ok");
      var err = form.querySelector(".err");
      var valid = email && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim());
      if (!valid) {
        if (err) err.classList.add("show");
        if (email) email.focus();
        return;
      }
      if (err) err.classList.remove("show");
      if (ok) ok.classList.add("show");
      var btn = form.querySelector('button[type="submit"]');
      if (btn) { btn.disabled = true; btn.style.opacity = ".6"; }
    });
  });

  /* ---------------- search ---------------- */
  var modal = document.getElementById("searchModal");
  var input = document.getElementById("searchInput");
  var results = document.getElementById("searchResults");
  var INDEX = window.HS_SEARCH || [];
  var BASE = (function () {
    var s = document.querySelectorAll('script[src*="assets/site.js"]');
    if (!s.length) return "";
    var src = s[s.length - 1].getAttribute("src") || "";
    return src.replace(/assets\/site\.js.*$/, "");
  })();

  function openSearch() {
    if (!modal) return;
    modal.classList.add("open");
    setTimeout(function () { if (input) input.focus(); }, 60);
    renderSearch("");
  }
  function closeSearch() { if (modal) modal.classList.remove("open"); }

  function renderSearch(q) {
    if (!results) return;
    var lang = currentLang();
    var query = q.trim().toLowerCase();
    var list = INDEX.filter(function (it) {
      if (!query) return it.rank < 4;
      return (it.en + " " + it.zh + " " + (it.cat || "")).toLowerCase().indexOf(query) > -1;
    }).slice(0, 9);
    if (!list.length) {
      results.innerHTML = '<div class="search-empty">' +
        (lang === "zh" ? "没有找到。试试品类名或产品名。" : "Nothing found. Try a category or a product name.") + "</div>";
      return;
    }
    results.innerHTML = list.map(function (it) {
      return '<a href="' + BASE + it.path + '"><span>' + (lang === "zh" ? it.zh : it.en) +
        '</span><span class="sr-cat">' + (lang === "zh" ? it.catZh || "" : it.cat || "") + "</span></a>";
    }).join("");
  }

  document.querySelectorAll("[data-search]").forEach(function (b) {
    b.addEventListener("click", function (e) { e.preventDefault(); openSearch(); });
  });
  if (modal) {
    modal.addEventListener("click", function (e) { if (e.target === modal) closeSearch(); });
  }
  if (input) input.addEventListener("input", function () { renderSearch(input.value); });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeSearch(); if (drawer) drawer.classList.remove("open"); }
    if (e.key === "/" && document.activeElement.tagName !== "INPUT" && document.activeElement.tagName !== "TEXTAREA") {
      if (INDEX.length) { e.preventDefault(); openSearch(); }
    }
  });


  /* ---------------- floating dock modals ---------------- */
  function openFModal(id) {
    var m = document.getElementById(id);
    if (!m) return;
    m.classList.add("open");
    document.documentElement.style.overflow = "hidden";
  }
  function closeFModals() {
    document.querySelectorAll(".fmodal.open").forEach(function (m) { m.classList.remove("open"); });
    document.documentElement.style.overflow = "";
  }
  document.querySelectorAll("[data-fmodal-open]").forEach(function (b) {
    b.addEventListener("click", function () { openFModal(b.getAttribute("data-fmodal-open")); });
  });
  document.querySelectorAll("[data-fmodal-close]").forEach(function (b) {
    b.addEventListener("click", closeFModals);
  });
  document.querySelectorAll(".fmodal").forEach(function (m) {
    m.addEventListener("click", function (e) { if (e.target === m) closeFModals(); });
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeFModals(); });

  /* ---------------- published product overrides (assets/products.js, written by admin) ---------------- */
  function applyProducts() {
    var data = window.HS_PRODUCTS || {};
    var lang = currentLang();
    Object.keys(data).forEach(function (pid) {
      var p = data[pid] || {};
      if (p.img) {
        document.querySelectorAll('img[data-pid="' + pid + '"]').forEach(function (img) { img.src = p.img; });
      }
      var name = lang === "zh" ? p.zh : p.en;
      if (name) {
        document.querySelectorAll('[data-pid="' + pid + '"][data-field="name"]').forEach(function (el) { el.textContent = name; });
      }
      if (p.en) {
        document.querySelectorAll('[data-pid="' + pid + '"][data-field="en"]').forEach(function (el) { el.textContent = p.en.toUpperCase(); });
      }
      var why = lang === "zh" ? p.why_zh : p.why_en;
      if (why) {
        document.querySelectorAll('[data-pid="' + pid + '"][data-field="why"]').forEach(function (el) { el.textContent = why; });
      }
    });
  }
  applyProducts();
  document.addEventListener("langchange", applyProducts);

  /* ---------------- init ---------------- */
  if (currentLang() === "zh") {
    applyLang("zh");
  } else {
    document.querySelectorAll("[data-setlang]").forEach(function (b) {
      b.classList.toggle("on", b.getAttribute("data-setlang") === "en");
    });
  }
  // 首次进入时同步默认品类的色号标签（成品图为透明底真实产品图，不需刷 SVG 色号）
  syncShadeLabel(activeShadeOf("lip"));
})();
