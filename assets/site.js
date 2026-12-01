/* IELTS HTK — progressive enhancements: navigation, snowfall, search, filters. */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* -----------------------------------------------------------------------
     Header + accessible mobile navigation
     ----------------------------------------------------------------------- */
  var header = document.querySelector("[data-site-header]");
  var navToggle = document.querySelector("[data-nav-toggle]");
  var nav = document.querySelector("#site-menu");
  var mobileQuery = window.matchMedia("(max-width: 900px)");

  function closeNav(returnFocus) {
    if (!header || !navToggle) return;
    header.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    if (returnFocus) navToggle.focus();
  }

  if (header && navToggle && nav) {
    navToggle.addEventListener("click", function () {
      var open = !header.classList.contains("is-open");
      header.classList.toggle("is-open", open);
      navToggle.setAttribute("aria-expanded", String(open));
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a") && mobileQuery.matches) closeNav(false);
    });

    document.addEventListener("click", function (event) {
      if (!header.classList.contains("is-open")) return;
      if (!header.contains(event.target)) closeNav(false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && header.classList.contains("is-open")) {
        closeNav(true);
      }
    });

    if (mobileQuery.addEventListener) {
      mobileQuery.addEventListener("change", function (event) {
        if (!event.matches) closeNav(false);
      });
    }

    var ticking = false;
    window.addEventListener(
      "scroll",
      function () {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(function () {
          header.classList.toggle("is-scrolled", window.scrollY > 8);
          ticking = false;
        });
      },
      { passive: true }
    );
  }

  /* -----------------------------------------------------------------------
     Reading progress
     ----------------------------------------------------------------------- */
  var progress = document.querySelector(".reading-progress span");
  if (progress) {
    var progressTick = false;
    var updateProgress = function () {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      progress.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
      progressTick = false;
    };
    window.addEventListener(
      "scroll",
      function () {
        if (progressTick) return;
        progressTick = true;
        window.requestAnimationFrame(updateProgress);
      },
      { passive: true }
    );
    window.addEventListener("resize", updateProgress, { passive: true });
    updateProgress();
  }

  /* -----------------------------------------------------------------------
     Snowfall — capped particle count, paused when hidden, opt-out preserved
     ----------------------------------------------------------------------- */
  var canvas = null;
  var ctx = null;
  var flakes = [];
  var snowFrame = null;
  var snowEnabled = false;
  var snowButtons = Array.prototype.slice.call(
    document.querySelectorAll("[data-snow-toggle]")
  );

  function storedSnowPreference() {
    try {
      return window.localStorage.getItem("ielts-snow");
    } catch (error) {
      return null;
    }
  }

  function snowAllowedByUser() {
    return storedSnowPreference() !== "off";
  }

  function setSnowButtons() {
    snowButtons.forEach(function (button) {
      var label = button.querySelector("[data-snow-label]");
      button.setAttribute("aria-pressed", String(snowEnabled));
      if (label) label.textContent = snowEnabled ? "Tuyết: bật" : "Tuyết: tắt";
      button.disabled = reduceMotion;
      if (reduceMotion) {
        button.setAttribute("aria-pressed", "false");
        if (label) label.textContent = "Giảm chuyển động";
        button.title = "Hiệu ứng tuyết tắt theo thiết lập giảm chuyển động của thiết bị.";
      }
    });
  }

  function snowCount() {
    if (window.innerWidth < 640) return 24;
    if (window.innerWidth < 1100) return 44;
    return 64;
  }

  function makeFlake(width, height) {
    var depth = Math.random();
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.7 + depth * 1.8,
      vy: 0.18 + depth * 0.48,
      drift: 0.12 + depth * 0.32,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.25 + depth * 0.55
    };
  }

  function resetFlakes() {
    var width = window.innerWidth;
    var height = window.innerHeight;
    var count = snowCount();
    flakes = [];
    for (var i = 0; i < count; i += 1) {
      var flake = makeFlake(width, height);
      flake.y = Math.random() * height;
      flakes.push(flake);
    }
  }

  function sizeCanvas() {
    if (!canvas || !ctx) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = window.innerWidth + "px";
    canvas.style.height = window.innerHeight + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    resetFlakes();
  }

  function drawSnow(timestamp) {
    if (!snowEnabled || !ctx || !canvas) return;
    var width = window.innerWidth;
    var height = window.innerHeight;
    ctx.clearRect(0, 0, width, height);
    var t = timestamp || 0;

    for (var i = 0; i < flakes.length; i += 1) {
      var flake = flakes[i];
      flake.y += flake.vy;
      flake.phase += 0.006;
      flake.x += Math.sin(flake.phase) * flake.drift;

      if (flake.y - flake.r > height) {
        flake.y = -flake.r * 2;
        flake.x = Math.random() * width;
      }
      if (flake.x < -8) flake.x = width + 8;
      if (flake.x > width + 8) flake.x = -8;

      ctx.beginPath();
      ctx.fillStyle = "rgba(236, 248, 255, " + flake.alpha + ")";
      ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
      ctx.fill();

      if (flake.r > 2.1) {
        ctx.beginPath();
        ctx.fillStyle = "rgba(255, 255, 255, " + (flake.alpha * 0.4) + ")";
        ctx.arc(flake.x - flake.r * 1.8, flake.y + flake.r * 1.2, flake.r * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    snowFrame = window.requestAnimationFrame(drawSnow);
  }

  function startSnow() {
    if (reduceMotion || canvas) {
      snowEnabled = false;
      setSnowButtons();
      return;
    }
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.className = "snowfall";
      canvas.setAttribute("aria-hidden", "true");
      document.body.appendChild(canvas);
      ctx = canvas.getContext("2d");
      sizeCanvas();
      window.addEventListener("resize", sizeCanvas, { passive: true });
    }
    snowEnabled = true;
    setSnowButtons();
    if (snowFrame === null) snowFrame = window.requestAnimationFrame(drawSnow);
  }

  function stopSnow(persist) {
    snowEnabled = false;
    if (snowFrame !== null) {
      window.cancelAnimationFrame(snowFrame);
      snowFrame = null;
    }
    if (canvas && ctx) {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
    setSnowButtons();
    if (persist) {
      try {
        window.localStorage.setItem("ielts-snow", "off");
      } catch (error) {
        /* Storage can be unavailable in private contexts; the toggle still works. */
      }
    }
  }

  snowButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      if (reduceMotion) return;
      if (snowEnabled) {
        stopSnow(true);
      } else {
        try {
          window.localStorage.setItem("ielts-snow", "on");
        } catch (error) {
          /* No persistence available; keep the session preference only. */
        }
        startSnow();
      }
    });
  });

  if (!reduceMotion && snowAllowedByUser() && !document.hidden) {
    startSnow();
  } else {
    setSnowButtons();
  }

  document.addEventListener("visibilitychange", function () {
    if (reduceMotion) return;
    if (document.hidden) {
      if (snowFrame !== null) {
        window.cancelAnimationFrame(snowFrame);
        snowFrame = null;
      }
    } else if (snowEnabled && snowFrame === null) {
      snowFrame = window.requestAnimationFrame(drawSnow);
    }
  });

  /* -----------------------------------------------------------------------
     Copy improved answers
     ----------------------------------------------------------------------- */
  var copySupported = Boolean(navigator.clipboard && window.isSecureContext);

  function legacyCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (error) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  Array.prototype.slice.call(document.querySelectorAll(".answer")).forEach(function (answer) {
    if (answer.closest("[data-no-copy]")) return;
    var text = answer.innerText.trim();
    if (text.length < 40) return;

    var actions = document.createElement("div");
    actions.className = "answer-actions";

    var button = document.createElement("button");
    button.type = "button";
    button.className = "copy-btn";
    button.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg><span class="copy-label">Sao chép</span>';

    var status = document.createElement("span");
    status.className = "sr-only";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");

    actions.appendChild(button);
    actions.appendChild(status);
    answer.insertAdjacentElement("afterend", actions);

    button.addEventListener("click", function () {
      var label = button.querySelector(".copy-label");

      function succeeded() {
        button.dataset.state = "done";
        label.textContent = "Đã sao chép";
        status.textContent = "Đã sao chép câu trả lời.";
        window.setTimeout(function () {
          button.dataset.state = "";
          label.textContent = "Sao chép";
        }, 2200);
      }

      function failed() {
        button.dataset.state = "error";
        label.textContent = "Không sao chép được";
        status.textContent = "Không thể sao chép. Hãy chọn văn bản và sao chép thủ công.";
        window.setTimeout(function () {
          button.dataset.state = "";
          label.textContent = "Sao chép";
        }, 2600);
      }

      if (copySupported) {
        navigator.clipboard.writeText(text).then(succeeded, function () {
          if (legacyCopy(text)) succeeded();
          else failed();
        });
      } else if (legacyCopy(text)) {
        succeeded();
      } else {
        failed();
      }
    });
  });

  /* -----------------------------------------------------------------------
     Home library search
     ----------------------------------------------------------------------- */
  var indexNode = document.getElementById("library-index");
  var searchInput = document.querySelector("[data-library-search]");
  var resultsNode = document.getElementById("library-results");
  var emptyNode = document.getElementById("library-empty");
  var countNode = document.querySelector("[data-library-count]");
  var clearButton = document.querySelector("[data-library-clear]");

  function normalize(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase()
      .trim();
  }

  var library = [];
  if (indexNode) {
    try {
      library = JSON.parse(indexNode.textContent);
    } catch (error) {
      library = [];
    }
  }

  function arrowIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  }

  function renderLibrary(items, query) {
    if (!resultsNode) return;
    resultsNode.textContent = "";

    items.forEach(function (item) {
      var card = document.createElement("a");
      card.className = "result-card";
      card.href = item.href;

      var top = document.createElement("div");
      top.className = "result-top";

      var tag = document.createElement("span");
      tag.className = "result-tag";
      tag.textContent = item.tag;

      var kind = document.createElement("span");
      kind.className = "result-kind";
      kind.textContent = item.kind;

      top.appendChild(tag);
      top.appendChild(kind);

      var title = document.createElement("h3");
      title.textContent = item.title;

      var desc = document.createElement("p");
      desc.textContent = item.desc;

      var open = document.createElement("span");
      open.className = "result-open";
      open.innerHTML = "Mở trang " + arrowIcon();

      card.appendChild(top);
      card.appendChild(title);
      card.appendChild(desc);
      card.appendChild(open);
      resultsNode.appendChild(card);
    });

    var isQuery = Boolean(query);
    resultsNode.hidden = items.length === 0;
    if (emptyNode) emptyNode.hidden = items.length !== 0;

    if (countNode) {
      if (isQuery) {
        countNode.innerHTML =
          "<strong>" + items.length + "</strong> kết quả cho “" + escapeHtml(query) + "”";
      } else {
        countNode.innerHTML = "<strong>" + items.length + "</strong> gợi ý để bắt đầu";
      }
    }
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  if (searchInput && resultsNode && library.length) {
    var featured = library.filter(function (item) {
      return item.featured;
    });

    renderLibrary(featured, "");

    var runSearch = function () {
      var raw = searchInput.value.trim();
      var query = normalize(raw);
      if (clearButton) clearButton.hidden = raw.length === 0;

      if (!query) {
        renderLibrary(featured, "");
        return;
      }

      var tokens = query.split(/\s+/).filter(Boolean);
      var matches = library.filter(function (item) {
        var haystack = normalize(
          [item.title, item.desc, item.tag, item.kind, item.keywords].join(" ")
        );
        return tokens.every(function (token) {
          return haystack.indexOf(token) !== -1;
        });
      });

      renderLibrary(matches, raw);
    };

    searchInput.addEventListener("input", runSearch);

    searchInput.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && searchInput.value) {
        searchInput.value = "";
        runSearch();
      }
    });

    if (clearButton) {
      clearButton.addEventListener("click", function () {
        searchInput.value = "";
        runSearch();
        searchInput.focus();
      });
    }

    var resetSearch = document.querySelector("[data-library-reset]");
    if (resetSearch) {
      resetSearch.addEventListener("click", function () {
        searchInput.value = "";
        runSearch();
        searchInput.focus();
      });
    }

    document.addEventListener("keydown", function (event) {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      var target = event.target;
      var tag = target && target.tagName ? target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select" || target.isContentEditable) {
        return;
      }
      event.preventDefault();
      searchInput.focus();
      searchInput.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  /* -----------------------------------------------------------------------
     Feedback index: search + part filters
     ----------------------------------------------------------------------- */
  var feedbackSearch = document.querySelector("[data-feedback-search]");
  var feedbackCards = Array.prototype.slice.call(
    document.querySelectorAll("[data-feedback-list] .qtab")
  );
  var feedbackChips = Array.prototype.slice.call(
    document.querySelectorAll("[data-filter-chip]")
  );
  var feedbackCount = document.querySelector("[data-filter-count]");
  var feedbackEmpty = document.querySelector("[data-filter-empty]");
  var feedbackClear = document.querySelector("[data-feedback-clear]");
  var activePart = "all";

  if (feedbackCards.length) {
    feedbackCards.forEach(function (card) {
      var section = card.closest("section.panel");
      var heading = section ? section.querySelector("h2") : null;
      card.dataset.indexText = normalize(
        [
          card.textContent,
          heading ? heading.textContent : "",
          card.dataset.keywords || ""
        ].join(" ")
      );
    });

    var sections = Array.prototype.slice
      .call(document.querySelectorAll("[data-feedback-list]"))
      .filter(function (section) {
        return section.querySelector(".qtab");
      });

    sections.forEach(function (section) {
      var heading = section.querySelector("h2");
      var total = section.querySelectorAll(".qtab").length;
      if (heading && !heading.querySelector(".count-badge")) {
        var badge = document.createElement("span");
        badge.className = "count-badge";
        badge.textContent = String(total);
        badge.setAttribute("aria-label", total + " câu hỏi");
        heading.appendChild(badge);
      }
    });

    var applyFeedbackFilter = function () {
      var raw = feedbackSearch ? feedbackSearch.value.trim() : "";
      var query = normalize(raw);
      var tokens = query.split(/\s+/).filter(Boolean);
      var visible = 0;

      feedbackCards.forEach(function (card) {
        var partMatch =
          activePart === "all" ||
          (activePart === "docx"
            ? card.dataset.source === "docx"
            : card.dataset.part === activePart);
        var textMatch = tokens.every(function (token) {
          return card.dataset.indexText.indexOf(token) !== -1;
        });
        var show = partMatch && textMatch;
        card.hidden = !show;
        if (show) visible += 1;
      });

      sections.forEach(function (section) {
        var any = Array.prototype.some.call(section.querySelectorAll(".qtab"), function (card) {
          return !card.hidden;
        });
        section.hidden = !any;
      });

      if (feedbackEmpty) feedbackEmpty.hidden = visible !== 0;
      if (feedbackCount) {
        feedbackCount.innerHTML =
          "<strong>" + visible + "</strong> / " + feedbackCards.length + " câu hỏi";
      }
      if (feedbackClear) feedbackClear.hidden = raw.length === 0;
    };

    if (feedbackSearch) {
      feedbackSearch.addEventListener("input", applyFeedbackFilter);
      feedbackSearch.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && feedbackSearch.value) {
          feedbackSearch.value = "";
          applyFeedbackFilter();
        }
      });
    }

    if (feedbackClear) {
      feedbackClear.addEventListener("click", function () {
        if (feedbackSearch) {
          feedbackSearch.value = "";
          feedbackSearch.focus();
        }
        applyFeedbackFilter();
      });
    }

    feedbackChips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        activePart = chip.dataset.filterChip || "all";
        feedbackChips.forEach(function (other) {
          other.setAttribute("aria-pressed", String(other === chip));
        });
        applyFeedbackFilter();
      });
    });

    var feedbackReset = document.querySelector("[data-feedback-reset]");
    if (feedbackReset) {
      feedbackReset.addEventListener("click", function () {
        activePart = "all";
        if (feedbackSearch) feedbackSearch.value = "";
        feedbackChips.forEach(function (chip) {
          chip.setAttribute("aria-pressed", String(chip.dataset.filterChip === "all"));
        });
        applyFeedbackFilter();
        if (feedbackSearch) feedbackSearch.focus();
      });
    }

    applyFeedbackFilter();
  }

  /* -----------------------------------------------------------------------
     Footer year
     ----------------------------------------------------------------------- */
  Array.prototype.slice.call(document.querySelectorAll("[data-year]")).forEach(function (node) {
    node.textContent = String(new Date().getFullYear());
  });
})();
