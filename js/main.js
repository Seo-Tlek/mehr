(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function initTheme() {
    var button = document.querySelector(".theme-toggle");
    if (!button) return;
    function apply(theme) {
      document.documentElement.setAttribute("data-theme", theme);
      var dark = theme === "dark";
      button.setAttribute("aria-pressed", dark ? "true" : "false");
      button.textContent = dark ? "Светлая" : "Тёмная";
      button.setAttribute("aria-label", dark ? "Включить светлую тему" : "Включить тёмную тему");
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", dark ? "#161310" : "#f6f0e6");
    }
    apply(document.documentElement.getAttribute("data-theme") || "light");
    button.addEventListener("click", function () {
      var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      try { localStorage.setItem("theme", next); } catch (err) {}
      apply(next);
    });
  }

  function initNav() {
    var toggle = document.querySelector(".nav-toggle");
    var nav = document.getElementById("site-nav");
    if (!toggle || !nav) return;
    function close() {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    }
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") close();
    });
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) close();
    });
  }

  function initProgress() {
    var bar = document.querySelector(".scroll-progress span");
    var label = document.querySelector("[data-current-section]");
    if (!bar && !label) return;
    var heads = Array.prototype.slice.call(document.querySelectorAll("main h2"));
    function onScroll() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      if (bar) bar.style.width = (ratio * 100) + "%";
      if (!label || !heads.length) return;
      var current = null;
      heads.forEach(function (head) {
        if (head.getBoundingClientRect().top < 140) current = head;
      });
      label.textContent = current ? current.textContent : "начало страницы";
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  function initReveal() {
    if (reduce || !("IntersectionObserver" in window)) return;
    var nodes = document.querySelectorAll(".reveal");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.16 });
    nodes.forEach(function (node) {
      var rect = node.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) return;
      node.classList.add("reveal-wait");
      io.observe(node);
    });
  }

  function animateCount(el) {
    var target = parseInt(el.getAttribute("data-count-to"), 10);
    if (!target && target !== 0) return;
    if (reduce) {
      el.textContent = String(target);
      return;
    }
    var start = null;
    function frame(now) {
      if (start === null) start = now;
      var p = Math.min(1, (now - start) / 700);
      el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function initCounters() {
    var nodes = document.querySelectorAll("[data-count-to]");
    if (!nodes.length || !("IntersectionObserver" in window)) {
      nodes.forEach(animateCount);
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        animateCount(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.6 });
    nodes.forEach(function (node) { io.observe(node); });
  }

  function initParallax() {
    if (reduce) return;
    var node = document.querySelector("[data-parallax]");
    if (!node) return;
    window.addEventListener("scroll", function () {
      var y = Math.min(window.scrollY, 500) * 0.08;
      node.style.transform = "translate3d(0," + y + "px,0)";
    }, { passive: true });
  }

  function initFlip() {
    document.querySelectorAll("[data-flip]").forEach(function (card) {
      var back = card.querySelector(".flip-back");
      if (back) back.setAttribute("aria-hidden", "true");
      card.addEventListener("click", function () {
        var on = card.classList.toggle("is-flipped");
        card.setAttribute("aria-expanded", on ? "true" : "false");
        if (back) back.setAttribute("aria-hidden", on ? "false" : "true");
      });
    });
  }

  function initChecklist() {
    var form = document.querySelector("[data-checklist]");
    if (!form) return;
    var scoreEl = document.getElementById("check-score");
    var fill = document.getElementById("trust-fill");
    var bands = [
      { min: 0, max: 3, label: "лучше воздержаться" },
      { min: 4, max: 7, label: "нужна дополнительная проверка" },
      { min: 8, max: 10, label: "признаков надёжности много" }
    ];
    fetch("/data/checklist.json")
      .then(function (res) { return res.json(); })
      .then(function (data) {
        if (data && data.results) bands = data.results;
      })
      .catch(function () {});

    function bandFor(score) {
      var found = bands[0];
      bands.forEach(function (band) {
        if (score >= band.min && score <= band.max) found = band;
      });
      return found;
    }

    function render() {
      var yes = form.querySelectorAll('input[value="yes"]:checked').length;
      var band = bandFor(yes);
      if (scoreEl) scoreEl.textContent = yes + " из 10. Ориентир: " + band.label + ".";
      if (fill) {
        fill.style.width = (yes * 10) + "%";
        fill.classList.remove("is-mid", "is-high");
        if (yes >= 8) fill.classList.add("is-high");
        else if (yes >= 4) fill.classList.add("is-mid");
      }
    }
    form.addEventListener("change", render);
  }

  function publishFundsCount(count) {
    var stat = document.querySelector("[data-stat='funds']");
    if (!stat || !count) return;
    var num = stat.querySelector("[data-funds-num]");
    if (!num || num.getAttribute("data-counted") === "1") return;
    num.setAttribute("data-counted", "1");
    num.setAttribute("data-count-to", String(count));
    num.textContent = "0";
    stat.hidden = false;
    animateCount(num);
  }

  function fundVisible(item) {
    if (!item || !item.name || !item.url) return false;
    var name = String(item.name);
    var url = String(item.url);
    if (name.indexOf("{") !== -1 || url.indexOf("{") !== -1) return false;
    if (url.indexOf("http") !== 0) return false;
    return true;
  }

  function initCatalog() {
    var list = document.getElementById("catalog-list");
    if (!list) return;
    var empty = document.getElementById("catalog-empty");
    var filters = document.getElementById("catalog-filters");
    var search = document.getElementById("catalog-search");
    var active = "все";
    var items = [];

    function draw() {
      var query = (search && search.value ? search.value : "").trim().toLowerCase();
      var shown = items.filter(function (item) {
        var cats = item.category || [];
        var inCat = active === "все" || cats.indexOf(active) !== -1;
        var blob = (item.name + " " + (item.description || "") + " " + cats.join(" ")).toLowerCase();
        return inCat && (!query || blob.indexOf(query) !== -1);
      });
      list.innerHTML = "";
      shown.forEach(function (item) {
        var card = document.createElement("article");
        card.className = "fund-card";
        var cats = document.createElement("p");
        cats.className = "fund-cats";
        cats.textContent = (item.category || []).join(" · ");
        var title = document.createElement("h2");
        title.textContent = item.name;
        var text = document.createElement("p");
        text.textContent = item.description || "";
        card.appendChild(cats);
        card.appendChild(title);
        card.appendChild(text);
        if (item.year) {
          var year = document.createElement("p");
          year.className = "fund-year";
          year.textContent = "Год основания: " + item.year;
          card.appendChild(year);
        }
        var link = document.createElement("p");
        var a = document.createElement("a");
        a.href = item.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = "Официальный сайт";
        link.appendChild(a);
        card.appendChild(link);
        list.appendChild(card);
      });
      if (empty) {
        empty.hidden = shown.length !== 0;
        if (!items.length) {
          empty.textContent = "Сейчас в каталоге нет карточек. Они появляются, когда у фонда указан официальный сайт.";
        } else if (!shown.length) {
          empty.textContent = "По этому запросу карточек нет. Снимите фильтр или измените поиск.";
        }
      }
      var countEl = document.getElementById("catalog-count");
      if (countEl) countEl.textContent = items.length ? ("Показано: " + shown.length) : "";
      publishFundsCount(items.length);
    }

    fetch("/data/funds.json")
      .then(function (res) { return res.json(); })
      .then(function (data) {
        items = (data || []).filter(fundVisible);
        var cats = [];
        items.forEach(function (item) {
          (item.category || []).forEach(function (cat) {
            if (cats.indexOf(cat) === -1) cats.push(cat);
          });
        });
        if (filters) {
          filters.innerHTML = "";
          ["все"].concat(cats).forEach(function (cat) {
            var button = document.createElement("button");
            button.type = "button";
            button.textContent = cat;
            button.setAttribute("aria-pressed", cat === active ? "true" : "false");
            button.addEventListener("click", function () {
              active = cat;
              filters.querySelectorAll("button").forEach(function (el) {
                el.setAttribute("aria-pressed", el === button ? "true" : "false");
              });
              draw();
            });
            filters.appendChild(button);
          });
        }
        draw();
      })
      .catch(function () {
        if (empty) {
          empty.hidden = false;
          empty.textContent = "Каталог сейчас не открылся. Обновите страницу чуть позже.";
        }
      });

    if (search) search.addEventListener("input", draw);
  }

  function initFundsStat() {
    if (!document.querySelector("[data-stat='funds']") || document.getElementById("catalog-list")) return;
    fetch("/data/funds.json")
      .then(function (res) { return res.json(); })
      .then(function (data) {
        publishFundsCount((data || []).filter(fundVisible).length);
      })
      .catch(function () {});
  }

  initTheme();
  initNav();
  initProgress();
  initReveal();
  initCounters();
  initParallax();
  initFlip();
  initChecklist();
  initCatalog();
  initFundsStat();
})();
