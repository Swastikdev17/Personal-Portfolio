(function () {
  "use strict";

  document.documentElement.classList.add("js-enabled");

  var prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 1. Theme Toggle */
  var themeToggle = document.getElementById("theme-toggle");
  var themeLabel = document.getElementById("theme-label");

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    if (themeToggle && themeLabel) {
      var isLight = theme === "light";
      themeToggle.setAttribute("aria-pressed", String(isLight));
      themeToggle.setAttribute("aria-label", isLight ? "Switch to dark theme" : "Switch to light theme");
      themeLabel.textContent = isLight ? "Dark" : "Light";
    }
  }

  var initialTheme = document.documentElement.getAttribute("data-theme") || "dark";
  applyTheme(initialTheme);

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      var current = document.documentElement.getAttribute("data-theme");
      var next = current === "light" ? "dark" : "light";
      applyTheme(next);
      try {
        localStorage.setItem("portfolio-theme", next);
      } catch (err) {
        /* Storage blocked or unavailable */
      }
    });
  }

  /* 2. Button Click Ripple Effect */
  var rippleButtons = document.querySelectorAll(".ripple-btn");

  rippleButtons.forEach(function (button) {
    button.addEventListener("click", function (event) {
      if (prefersReducedMotion) return;

      var rect = button.getBoundingClientRect();
      var size = Math.max(rect.width, rect.height) * 2;
      var x = event.clientX ? event.clientX - rect.left - size / 2 : rect.width / 2 - size / 2;
      var y = event.clientY ? event.clientY - rect.top - size / 2 : rect.height / 2 - size / 2;

      var ripple = document.createElement("span");
      ripple.className = "ripple-circle";
      ripple.style.width = size + "px";
      ripple.style.height = size + "px";
      ripple.style.left = x + "px";
      ripple.style.top = y + "px";

      button.appendChild(ripple);

      window.setTimeout(function () {
        if (ripple.parentNode) {
          ripple.parentNode.removeChild(ripple);
        }
      }, 600);
    });
  });

  /* 3. Mobile Navigation Menu */
  var menuToggle = document.getElementById("menu-toggle");
  var primaryNav = document.getElementById("primary-nav");
  var navLinks = document.querySelectorAll(".nav-link");

  function closeMenu() {
    if (!menuToggle || !primaryNav) return;
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation menu");
    primaryNav.classList.remove("is-open");
  }

  if (menuToggle && primaryNav) {
    menuToggle.addEventListener("click", function () {
      var expanded = menuToggle.getAttribute("aria-expanded") === "true";
      var nextState = !expanded;
      menuToggle.setAttribute("aria-expanded", String(nextState));
      menuToggle.setAttribute("aria-label", nextState ? "Close navigation menu" : "Open navigation menu");
      primaryNav.classList.toggle("is-open", nextState);
    });

    navLinks.forEach(function (link) {
      link.addEventListener("click", function () {
        closeMenu();
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && primaryNav.classList.contains("is-open")) {
        closeMenu();
        menuToggle.focus();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 720 && primaryNav.classList.contains("is-open")) {
        closeMenu();
      }
    });
  }

  /* 4. Expandable Project Details */
  var detailButtons = document.querySelectorAll(".details-toggle");

  detailButtons.forEach(function (button) {
    var controlsId = button.getAttribute("aria-controls");
    var panel = controlsId ? document.getElementById(controlsId) : null;
    var labelEl = button.querySelector(".toggle-text");
    if (!panel) return;

    button.addEventListener("click", function () {
      var isExpanded = button.getAttribute("aria-expanded") === "true";

      if (isExpanded) {
        button.setAttribute("aria-expanded", "false");
        if (labelEl) labelEl.textContent = "Show details";
        panel.classList.remove("is-open");

        if (prefersReducedMotion) {
          panel.hidden = true;
          return;
        }

        panel.style.height = panel.scrollHeight + "px";
        void panel.offsetHeight;
        panel.style.height = "0px";

        panel.addEventListener("transitionend", function onClose(e) {
          if (e.propertyName !== "height") return;
          panel.removeEventListener("transitionend", onClose);
          if (button.getAttribute("aria-expanded") === "false") {
            panel.hidden = true;
            panel.style.height = "";
          }
        });
      } else {
        button.setAttribute("aria-expanded", "true");
        if (labelEl) labelEl.textContent = "Hide details";
        panel.hidden = false;

        if (prefersReducedMotion) {
          panel.classList.add("is-open");
          return;
        }

        panel.classList.add("is-animating");
        panel.style.height = "0px";
        void panel.offsetHeight;
        var targetHeight = panel.scrollHeight;
        panel.style.height = targetHeight + "px";

        requestAnimationFrame(function () {
          panel.classList.add("is-open");
        });

        panel.addEventListener("transitionend", function onOpen(e) {
          if (e.propertyName !== "height") return;
          panel.removeEventListener("transitionend", onOpen);
          if (button.getAttribute("aria-expanded") === "true") {
            panel.style.height = "auto";
            panel.classList.remove("is-animating");
          }
        });
      }
    });
  });

  /* 5. Reading Progress & Active Section Highlight */
  var progressBar = document.getElementById("reading-progress-bar");
  var sections = document.querySelectorAll("main section[id]");

  function updateScrollUI() {
    var scrollTop = window.scrollY || window.pageYOffset;
    var docHeight = document.documentElement.scrollHeight - window.innerHeight;

    if (progressBar) {
      var progress = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      progressBar.style.width = progress + "%";
    }

    var currentId = "";
    var offset = 140;
    sections.forEach(function (sec) {
      var top = sec.offsetTop - offset;
      if (scrollTop >= top) {
        currentId = sec.getAttribute("id");
      }
    });

    navLinks.forEach(function (link) {
      var target = link.getAttribute("data-section");
      link.classList.toggle("active", target === currentId);
    });
  }

  window.addEventListener("scroll", updateScrollUI, { passive: true });
  updateScrollUI();

  /* 6. Staggered Scroll Reveal, SVG Draw, and Replay Button */
  var revealElements = document.querySelectorAll(".reveal");
  var svgDiagrams = document.querySelectorAll(".svg-draw");
  var replayButton = document.getElementById("replay-animations");
  var observer = null;

  function showAllImmediately() {
    revealElements.forEach(function (el) {
      el.style.setProperty("--reveal-delay", "0ms");
      el.classList.add("is-visible");
    });
    svgDiagrams.forEach(function (svg) {
      svg.classList.add("is-drawn");
    });
  }

  function initScrollObserver() {
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      showAllImmediately();
      return;
    }

    if (observer) {
      observer.disconnect();
    }

    observer = new IntersectionObserver(
      function (entries, obs) {
        var visibleBatchIndex = 0;
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var delay = Math.min(visibleBatchIndex * 75, 360);
          visibleBatchIndex += 1;

          if (entry.target.classList.contains("reveal")) {
            entry.target.style.setProperty("--reveal-delay", delay + "ms");
            entry.target.classList.add("is-visible");
          }
          if (entry.target.classList.contains("svg-draw")) {
            entry.target.classList.add("is-drawn");
          }
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.14 }
    );

    revealElements.forEach(function (el) {
      observer.observe(el);
    });
    svgDiagrams.forEach(function (svg) {
      observer.observe(svg);
    });
  }

  initScrollObserver();

  if (replayButton) {
    replayButton.addEventListener("click", function () {
      if (prefersReducedMotion) {
        showAllImmediately();
        return;
      }

      revealElements.forEach(function (el) {
        el.classList.remove("is-visible");
        el.style.setProperty("--reveal-delay", "0ms");
      });
      svgDiagrams.forEach(function (svg) {
        svg.classList.remove("is-drawn");
      });

      /* Force reflow so CSS transitions reset cleanly */
      void document.body.offsetHeight;

      initScrollObserver();
    });
  }
})();
