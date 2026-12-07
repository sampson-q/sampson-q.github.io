(function () {
  "use strict";

  function activateTab(tabId, updateHash) {
    var btns = document.querySelectorAll(".tab-btn[data-tab]");
    var panels = document.querySelectorAll(".tab-panel");
    if (!btns.length || !panels.length) return;

    var target = document.getElementById(tabId);
    if (!target) return;

    btns.forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tabId);
    });
    panels.forEach(function (panel) {
      panel.classList.toggle("active", panel.id === tabId);
    });

    if (updateHash) {
      history.replaceState(null, "", "#" + tabId);
    }
  }

  function enhanceCodeBlocks(root) {
    var container = root || document;
    var pres = container.querySelectorAll(".writeup pre");
    pres.forEach(function (pre) {
      if (pre.parentElement && pre.parentElement.classList.contains("pre-wrap")) {
        return;
      }
      var wrap = document.createElement("div");
      wrap.className = "pre-wrap";
      pre.parentNode.insertBefore(wrap, pre);
      wrap.appendChild(pre);

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "copy-btn";
      btn.textContent = "copy";
      btn.addEventListener("click", function () {
        var text = pre.innerText || pre.textContent || "";
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            btn.textContent = "copied";
            setTimeout(function () {
              btn.textContent = "copy";
            }, 1400);
          });
        }
      });
      wrap.appendChild(btn);
    });
  }

  function initTabs() {
    var btns = document.querySelectorAll(".tab-btn[data-tab]");
    if (!btns.length) return;

    btns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        activateTab(btn.getAttribute("data-tab"), true);
      });
    });

    var hash = window.location.hash.replace(/^#/, "");
    if (hash) {
      if (hash.indexOf("writeup=") === 0) {
        activateTab("ctfs", false);
        var slug = decodeURIComponent(hash.slice("writeup=".length));
        var trigger = document.querySelector('[data-writeup-slug="' + slug + '"]');
        if (trigger) {
          loadInlineWriteup(trigger, false);
        }
      } else if (document.getElementById(hash)) {
        activateTab(hash, false);
      }
    }
  }

  function initFilters() {
    var filterBtns = document.querySelectorAll(".filter-btn[data-filter]");
    if (!filterBtns.length) return;

    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var filter = btn.getAttribute("data-filter");
        filterBtns.forEach(function (b) {
          b.classList.toggle("active", b === btn);
        });
        document.querySelectorAll("[data-platform]").forEach(function (item) {
          var show = filter === "all" || item.getAttribute("data-platform") === filter;
          item.style.display = show ? "" : "none";
        });
      });
    });
  }

  function resolveRelativeUrls(article, baseHref) {
    var base = new URL(baseHref, window.location.href);

    article.querySelectorAll("img[src]").forEach(function (img) {
      var raw = img.getAttribute("src");
      if (raw && !/^(https?:|data:|\/)/i.test(raw)) {
        img.setAttribute("src", new URL(raw, base).href);
      }
    });

    article.querySelectorAll("a[href]").forEach(function (link) {
      var raw = link.getAttribute("href");
      if (raw && !/^(https?:|mailto:|#|\/)/i.test(raw)) {
        link.setAttribute("href", new URL(raw, base).href);
      }
    });
  }

  function loadInlineWriteup(trigger, pushHash) {
    var url = trigger.getAttribute("data-writeup-url");
    var slug = trigger.getAttribute("data-writeup-slug");
    var title = trigger.getAttribute("data-writeup-title") || "Writeup";
    var reader = document.getElementById("ctf-reader");
    var readerBody = document.getElementById("ctf-reader-body");
    var readerTitle = document.getElementById("ctf-reader-title");
    var readerStandalone = document.getElementById("ctf-reader-standalone");

    if (!url || !reader || !readerBody) {
      if (url) window.location.href = url;
      return;
    }

    fetch(url)
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.text();
      })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, "text/html");
        var article = doc.querySelector("article.writeup");
        if (!article) throw new Error("Missing writeup article");

        var imported = document.importNode(article, true);
        resolveRelativeUrls(imported, url);

        readerBody.innerHTML = "";
        readerBody.appendChild(imported);
        if (readerTitle) readerTitle.textContent = title;
        if (readerStandalone) readerStandalone.setAttribute("href", url);

        reader.hidden = false;
        enhanceCodeBlocks(readerBody);
        if (pushHash && slug) {
          history.replaceState(null, "", "#writeup=" + encodeURIComponent(slug));
        }
        reader.scrollIntoView({ behavior: "smooth", block: "start" });
      })
      .catch(function () {
        window.location.href = url;
      });
  }

  function initInlineReader() {
    var reader = document.getElementById("ctf-reader");
    var closeBtn = document.getElementById("ctf-reader-close");

    document.querySelectorAll("[data-writeup-url]").forEach(function (trigger) {
      trigger.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        loadInlineWriteup(trigger, true);
      });
    });

    if (closeBtn && reader) {
      closeBtn.addEventListener("click", function () {
        reader.hidden = true;
        var body = document.getElementById("ctf-reader-body");
        if (body) body.innerHTML = "";
        history.replaceState(null, "", "#ctfs");
      });
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    initTabs();
    initFilters();
    initInlineReader();
    enhanceCodeBlocks(document);
  });
})();
