// Built with the assistance of Gemini (Google AI)



// --- 1. Canvas scaling & viewport-fixed navigation ---
let currentScale = 1;

function getActiveCanvas() {
  const compact = matchMedia("(max-aspect-ratio: 4/5) and (max-width: 1200px)").matches;
  return document.querySelector(`.canvas-shell ${compact ? ".mobile-canvas" : ".desktop-canvas"}`);
}

(function hoistFixedNavs() {
  document.querySelectorAll(".canvas-shell .canvas").forEach((canvas) => {
    const nav = canvas.querySelector(".nav");
    if (!nav || nav.closest(".nav-fixed-host")) return;

    const isMobile = canvas.classList.contains("mobile-canvas");
    const host = document.createElement("div");
    host.className = isMobile
      ? "mobile-canvas nav-fixed-host"
      : "desktop-canvas nav-fixed-host";
    host.dataset.cw = canvas.dataset.width || (isMobile ? "768" : "4480");

    host.appendChild(nav);
    document.body.appendChild(host);
  });
})();

function fitCanvas() {
  const canvas = getActiveCanvas();
  if (!canvas) return;

  const cw = Number(canvas.dataset.width) || canvas.offsetWidth;
  const ch = Number(canvas.dataset.height) || canvas.offsetHeight;
  if (!cw || !ch) return;

  const applyScale = () => {
    const vw = document.documentElement.clientWidth;
    const vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    const s = vw / cw;
    currentScale = s;
    document.documentElement.style.setProperty("--s", s);
    document.documentElement.style.setProperty("--cw", cw);
    canvas.style.width = cw + "px";

    if (document.body.classList.contains("page-fit-height")) {
      canvas.parentElement.style.height = vh + "px";
      canvas.style.height = (vh / s) + "px";
    } else {
      canvas.style.height = ch + "px";
      canvas.parentElement.style.height = Math.ceil(ch * s) + "px";
    }

    canvas.style.transform = `scale(${s})`;
    canvas.parentElement.style.width = vw + "px";

    document.querySelectorAll(".nav-fixed-host").forEach((host) => {
      const hCw = Number(host.dataset.cw) || cw;
      host.style.width = hCw + "px";
      host.style.transform = `scale(${vw / hCw})`;
    });

    return vw;
  };

  const firstVw = applyScale();
  if (document.documentElement.clientWidth !== firstVw) {
    applyScale();
  }
}

addEventListener("resize", fitCanvas);
addEventListener("orientationchange", fitCanvas);
addEventListener("load", fitCanvas);
if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", fitCanvas);
}
fitCanvas();

// --- 2. Wavy scroll progress bar (.nav-line) ---
(function initWavyNavLine() {
  const SVG_NS = "http://www.w3.org/2000/svg";
  const instances = [];

  document.querySelectorAll(".nav-line").forEach((lineEl) => {
    const isMobile = Boolean(lineEl.closest(".mobile-canvas"));
    const width = isMobile ? 259 : 980;
    const stroke = isMobile ? 6 : 20;
    const amp = isMobile ? 9 : 28;
    const wavelength = isMobile ? 38 : 145;

    lineEl.classList.add("nav-line--wavy");

    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", `0 ${-amp - stroke} ${width} ${(amp + stroke) * 2}`);
    svg.setAttribute("preserveAspectRatio", "none");

    const straightPath = document.createElementNS(SVG_NS, "path");
    straightPath.setAttribute("fill", "none");
    straightPath.setAttribute("stroke", "rgba(255, 255, 255, 0.9)");
    straightPath.setAttribute("stroke-width", stroke);
    straightPath.setAttribute("stroke-linecap", "round");

    const wavePath = document.createElementNS(SVG_NS, "path");
    wavePath.setAttribute("fill", "none");
    wavePath.setAttribute("stroke", "#00ffff");
    wavePath.setAttribute("stroke-width", stroke);
    wavePath.setAttribute("stroke-linecap", "round");
    wavePath.style.filter = isMobile
      ? "drop-shadow(0 0 5px rgba(0, 255, 255, 0.6))"
      : "drop-shadow(0 0 14px rgba(0, 255, 255, 0.6))";

    svg.appendChild(straightPath);
    svg.appendChild(wavePath);
    lineEl.appendChild(svg);

    instances.push({ width, amp, wavelength, straightPath, wavePath });
  });

  if (!instances.length) return;

  let targetProgress = 0;
  let smoothProgress = 0;
  let phase = 0;
  let lastTime = performance.now();

  function readScrollProgress() {
    const maxScroll = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight
    );
    targetProgress = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
  }

  window.addEventListener("scroll", readScrollProgress, { passive: true });
  window.addEventListener("resize", readScrollProgress);
  readScrollProgress();

  function renderWaves(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    smoothProgress += (targetProgress - smoothProgress) * Math.min(1, dt * 10);
    if (smoothProgress > 0.001) {
      phase += dt * 3.2;
    }

    for (const inst of instances) {
      const { width, amp, wavelength, straightPath, wavePath } = inst;
      const splitX = smoothProgress * width;

      if (splitX < width - 0.5) {
        straightPath.setAttribute("d", `M ${splitX.toFixed(1)} 0 L ${width} 0`);
        straightPath.style.opacity = "1";
      } else {
        straightPath.style.opacity = "0";
      }

      if (splitX > 1) {
        const steps = Math.max(12, Math.ceil(splitX / (wavelength / 10)));
        const k = (Math.PI * 2) / wavelength;
        let d = "";
        for (let i = 0; i <= steps; i++) {
          const x = (i / steps) * splitX;
          const edgeFade = Math.min(1, x / (wavelength * 0.35));
          const tipFade =
            smoothProgress < 0.995
              ? Math.min(1, (splitX - x) / (wavelength * 0.45))
              : 1;
          const y = Math.sin(x * k - phase) * amp * edgeFade * tipFade;
          d += i === 0 ? `M ${x.toFixed(1)} ${y.toFixed(2)}` : ` L ${x.toFixed(1)} ${y.toFixed(2)}`;
        }
        wavePath.setAttribute("d", d);
        wavePath.style.opacity = "1";
      } else {
        wavePath.style.opacity = "0";
      }
    }

    requestAnimationFrame(renderWaves);
  }

  requestAnimationFrame(renderWaves);
})();

// --- 2.5. Ambient Music (Toggle) & Soft Cursor Wave Sound ---
(function initSiteAudio() {
  const MUSIC_SRC = "assets/konstantinpazuzustudio-beside-the-sea-harp-and-ocean-525286.mp3";
  const CURSOR_SRC = "assets/u_2ozkptnlp9-rowing-wave-sound-1-151181.mp3";
  const STORAGE_KEY = "baodeyyy_music_on";

  // Tune these (0.0 to 1.0)
  const MUSIC_MAX_VOL = 0.22;   // soothing background harp & ocean
  const CURSOR_MAX_VOL = 0.35;  // soft but audible wave on cursor move

  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  const bgMusic = new Audio(MUSIC_SRC);
  bgMusic.loop = true;
  bgMusic.preload = "auto";
  bgMusic.volume = 0;

  const cursorAudio = new Audio(CURSOR_SRC);
  cursorAudio.loop = true;
  cursorAudio.preload = "auto";
  cursorAudio.volume = 0;

  // Helpful console check if a file path is wrong
  bgMusic.addEventListener("error", () => console.error("Music file not found:", MUSIC_SRC));
  cursorAudio.addEventListener("error", () => console.error("Cursor sound not found:", CURSOR_SRC));

  let musicEnabled = true;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved !== null) musicEnabled = saved === "true";
  } catch {}

  let unlocked = false;
  let musicVol = 0;
  let cursorVol = 0;
  let cursorTargetVol = 0;
  let lastX = null;
  let lastY = null;
  let lastMoveTime = 0;

  function unlockAudio(ev) {
    if (unlocked) return;
    unlocked = true;

    // Start cursor audio once and keep it running silently (volume = 0 when idle)
    cursorAudio.volume = 0;
    cursorAudio.play().catch((err) => console.warn("Cursor audio blocked:", err));

    const clickedToggle = ev?.target instanceof Element && ev.target.closest(".ToggleVert");
    if (musicEnabled && !clickedToggle && !document.hidden) {
      bgMusic.play().catch(() => {});
    }

    window.removeEventListener("pointerdown", unlockAudio, true);
    window.removeEventListener("keydown", unlockAudio, true);
    window.removeEventListener("touchstart", unlockAudio, true);
  }

  window.addEventListener("pointerdown", unlockAudio, { capture: true, passive: true });
  window.addEventListener("keydown", unlockAudio, { capture: true, passive: true });
  window.addEventListener("touchstart", unlockAudio, { capture: true, passive: true });

  // Soft velocity-reactive water sound when moving the cursor
  window.addEventListener("pointermove", (ev) => {
    if (!ev.isPrimary || ev.pointerType === "touch") return;
    const now = performance.now();

    if (lastX !== null && lastY !== null) {
      const dist = Math.hypot(ev.clientX - lastX, ev.clientY - lastY);
      const dt = Math.max(now - lastMoveTime, 8);

      if (dist > 1) {
        const speed = dist / dt;
        const intensity = clamp(speed / 1.4, 0, 1);
        const target = 0.08 + intensity * (CURSOR_MAX_VOL - 0.08);
        cursorTargetVol = Math.max(cursorTargetVol, target);
        cursorAudio.playbackRate = clamp(0.95 + intensity * 0.15, 0.92, 1.12);
        lastMoveTime = now;
      }
    } else {
      lastMoveTime = now;
    }

    lastX = ev.clientX;
    lastY = ev.clientY;
  }, { passive: true });

  let lastFrame = performance.now();
  function tick(now) {
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;

    // 1. Background music fade-in / fade-out
    const musicTarget = musicEnabled && unlocked && !document.hidden ? MUSIC_MAX_VOL : 0;
    const musicRate = musicTarget > musicVol ? 2.2 : 5.5;
    musicVol += (musicTarget - musicVol) * (1 - Math.exp(-musicRate * dt));

    if (musicTarget > 0) {
      if (bgMusic.paused) bgMusic.play().catch(() => {});
      bgMusic.volume = clamp(musicVol, 0, 1);
    } else if (musicVol <= 0.002) {
      musicVol = 0;
      bgMusic.volume = 0;
      if (!bgMusic.paused) bgMusic.pause();
    } else {
      bgMusic.volume = clamp(musicVol, 0, 1);
    }

    // 2. Cursor wave sound decay & smoothing
    if (now - lastMoveTime > 220 || document.hidden) {
      cursorTargetVol *= Math.exp(-4.5 * dt);
      if (cursorTargetVol < 0.001) cursorTargetVol = 0;
    }

    cursorVol += (cursorTargetVol - cursorVol) * (1 - Math.exp(-12 * dt));
    cursorAudio.volume = unlocked && !document.hidden ? clamp(cursorVol, 0, 1) : 0;

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);

  window.SiteAudio = {
    isMusicOn: () => musicEnabled,
    setMusic(on) {
      musicEnabled = Boolean(on);
      unlocked = true;
      if (cursorAudio.paused) cursorAudio.play().catch(() => {});
      try {
        localStorage.setItem(STORAGE_KEY, String(musicEnabled));
      } catch {}
      if (musicEnabled && !document.hidden) {
        bgMusic.play().catch(() => {});
      }
    },
  };
})();



// --- 3. Mount LiquidUI components (ui.js) ---
(function mountLiquidUI() {
  if (!window.React || !window.ReactDOM || !window.Motion || !window.LiquidUI) {
    console.error("LiquidUI missing dependency:", {
      React: !!window.React,
      ReactDOM: !!window.ReactDOM,
      Motion: !!window.Motion,
      LiquidUI: !!window.LiquidUI,
    });
    return;
  }

  const e = React.createElement;
  const {
    NavBar,
    PillBtn,
    HamBtn,
    ToggleVert,
    WaveHeaderReveal,
    ConvexLensCursor,
  } = window.LiquidUI;

  const bgRef = { current: document.getElementById("bg-water") };

  const NAV_LINKS = [
    { label: "About", href: "about.html" },
    { label: "Projects", href: "projects.html" },
    { label: "Contact", href: "contact.html" },
  ];

  // Global cursors
  const cursorHost = document.createElement("div");
  cursorHost.id = "ui-cursors-root";
  document.body.appendChild(cursorHost);
  ReactDOM.createRoot(cursorHost).render(
    e(ConvexLensCursor, { size: 80, backdropImage: bgRef })
  );

  if (matchMedia("(pointer: fine)").matches) {
    const frogCursor = document.createElement("img");
    frogCursor.alt = "";
    frogCursor.className = "frog-img-cursor";

    const enableFrogCursor = () => document.body.classList.add("has-frog-cursor");
    frogCursor.addEventListener("load", enableFrogCursor);
    frogCursor.addEventListener("error", () => {
      console.error("FrogCursor image not found at:", frogCursor.src);
    });

    frogCursor.src = "assets/FrogCursor.webp";
    document.body.appendChild(frogCursor);
    if (frogCursor.complete && frogCursor.naturalWidth > 0) {
      enableFrogCursor();
    }

    const HIDE_FROG_SELECTOR =
      "[data-convex-lens='true'], .HeadingOne, .BodyText, .Subtitle, .CardImg, .CardImgTxt, iframe";

    addEventListener(
      "pointermove",
      (ev) => {
        frogCursor.style.transform = `translate3d(${ev.clientX}px, ${ev.clientY}px, 0)`;
        const target = ev.target instanceof Element ? ev.target : null;
        const hideFrog = Boolean(target && target.closest(HIDE_FROG_SELECTOR));
        frogCursor.classList.toggle("is-hidden", hideFrog);
        if (!hideFrog) frogCursor.style.opacity = "1";
      },
      { passive: true }
    );

    addEventListener("pointerdown", () => frogCursor.classList.add("is-down"));
    addEventListener("pointerup", () => frogCursor.classList.remove("is-down"));
    document.addEventListener("mouseleave", () => frogCursor.classList.add("is-hidden"));
  }

  // Nav pills (NavBar + PillBtn)
  document.querySelectorAll(".nav-right .pills").forEach((pillsEl) => {
    const slot = document.createElement("div");
    slot.className = "ui-nav-slot";
    pillsEl.replaceWith(slot);

    ReactDOM.createRoot(slot).render(
      e(
        NavBar,
        { label: "Primary navigation", backdropImage: bgRef },
        e(
          "ul",
          { className: "ui-nav-list" },
          NAV_LINKS.map((item) =>
            e(
              "li",
              { key: item.href },
              e(PillBtn, { href: item.href, backdropImage: bgRef }, item.label)
            )
          )
        )
      )
    );
  });

  // Hamburger button & full-screen water-background menu
  function HamWithMenu() {
    const [open, setOpen] = React.useState(false);
    const [resetKey, setResetKey] = React.useState(0);

    const closeMenu = () => {
      setOpen(false);
      setResetKey((k) => k + 1);
    };

    React.useEffect(() => {
      document.body.classList.toggle("is-ham-open", open);
      if (!open) return;
      const onKey = (ev) => {
        if (ev.key === "Escape") closeMenu();
      };
      window.addEventListener("keydown", onKey);
      return () => {
        window.removeEventListener("keydown", onKey);
        document.body.classList.remove("is-ham-open");
      };
    }, [open]);

    const allLinks = [{ label: "Home", href: "index.html" }, ...NAV_LINKS];

    const overlay = open
      ? ReactDOM.createPortal(
          e(
            "div",
            {
              className: "ui-ham-overlay",
              role: "dialog",
              "aria-modal": "true",
              "aria-label": "Site navigation",
            },
            e(
              "a",
              { href: "index.html", className: "ui-ham-logo", onClick: closeMenu },
              e("img", { src: "assets/FrogLogoLine.png", alt: "Baodeyyy logo" }),
              e("span", null, "@Baodeyyy")
            ),
            e(
              "button",
              {
                type: "button",
                className: "ui-ham-close",
                "aria-label": "Close menu",
                onClick: closeMenu,
              },
              e(
                "svg",
                { viewBox: "0 0 32 32", width: "32", height: "32", "aria-hidden": "true" },
                e("line", { x1: "16", y1: "4", x2: "16", y2: "28" }),
                e("line", { x1: "4", y1: "16", x2: "11", y2: "16" }),
                e("line", { x1: "21", y1: "16", x2: "28", y2: "16" })
              )
            ),
            e(
              "nav",
              { className: "ui-ham-links" },
              allLinks.map((item) =>
                e(
                  "div",
                  { key: item.href, onClick: closeMenu },
                  e(PillBtn, { href: item.href, backdropImage: bgRef }, item.label)
                )
              )
            )
          ),
          document.body
        )
      : null;

    return e(
      React.Fragment,
      null,
      e(
        "div",
        { className: "ui-ham-scale" },
        e(HamBtn, {
          key: resetKey,
          backdropImage: bgRef,
          onToggle: (next) => setOpen(next),
        })
      ),
      overlay
    );
  }

  document.querySelectorAll(".nav-right .hamburger").forEach((hamEl) => {
    const slot = document.createElement("div");
    slot.className = "ui-ham-slot";
    hamEl.replaceWith(slot);
    ReactDOM.createRoot(slot).render(e(HamWithMenu));
  });

  // Vertical toggle
  document.querySelectorAll(".nav-right .toggle").forEach((toggleEl) => {
    const slot = document.createElement("div");
    slot.className = "ui-toggle-slot";
    toggleEl.replaceWith(slot);

    ReactDOM.createRoot(slot).render(
      e(
        "div",
        { className: "ui-toggle-scale" },
        e(ToggleVert, {
          backdropImage: bgRef,
          defaultOn: window.SiteAudio ? window.SiteAudio.isMusicOn() : true,
          onToggle: (next) => window.SiteAudio?.setMusic(next),
        })
      )
    );
  });


  // About page name pills & stay-open () reveal
  document.querySelectorAll(".about-pill-slot").forEach((slot) => {
    const label = slot.dataset.label || "";
    const width = slot.dataset.width ? `${slot.dataset.width}px` : undefined;

    ReactDOM.createRoot(slot).render(
      e(
        PillBtn,
        {
          backdropImage: bgRef,
          style: width ? { width } : undefined,
        },
        label
      )
    );
  });

  document.querySelectorAll(".about-paren-reveal").forEach((el) => {
    const open = () => el.classList.add("is-open");
    el.addEventListener("pointerenter", open, { once: true });
    el.addEventListener("click", open, { once: true });
    el.addEventListener("focus", open, { once: true });
  });

  // WaveHeaderReveal entry animation & convex lens targets
  function OriginalWaveMount({ nodes }) {
    let offsetChars = 0;

    function renderNode(node, key) {
      if (node.type === "br") return e("br", { key });
      if (node.type === "span") {
        return e(
          "span",
          { key, className: node.className },
          node.children.map((child, i) => renderNode(child, `${key}-${i}`))
        );
      }
      const text = node.text;
      if (!text.trim()) return text;
      const delayOffset = offsetChars * 0.055;
      offsetChars += text.replace(/\s+/g, "").length;
      return e(WaveHeaderReveal, {
        key,
        text,
        as: "span",
        delayOffset,
        stepDelay: 0.055,
      });
    }

    return e(
      React.Fragment,
      null,
      nodes.map((n, i) => renderNode(n, i))
    );
  }

  function serializeChildNodes(el) {
    return Array.from(el.childNodes).map((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        return { type: "text", text: node.textContent };
      }
      if (node.nodeName === "BR") return { type: "br" };
      if (node.nodeType === Node.ELEMENT_NODE) {
        return {
          type: "span",
          className: node.className,
          children: serializeChildNodes(node),
        };
      }
      return { type: "text", text: "" };
    });
  }

  const waveSelectors = [
    ".landing-title",
    ".landing-2026",
    ".landing-bao",
    ".landing-welcome",
    ".page-heading",
    ".about-copy .line",
    ".areas h2",
    ".ui-wave-target",
  ];

  document.querySelectorAll(waveSelectors.join(", ")).forEach((el) => {
    if (el.tagName === "A" && (el.style.opacity === "0" || getComputedStyle(el).opacity === "0")) return;
    const nodes = serializeChildNodes(el);
    el.setAttribute("data-convex-lens", "true");
    el.innerHTML = "";
    ReactDOM.createRoot(el).render(e(OriginalWaveMount, { nodes }));
  });

  document
    .querySelectorAll(".landing-location, .landing-email, .identity span, .footer")
    .forEach((el) => el.setAttribute("data-convex-lens", "true"));
})();

// --- 4. 3D text orbit around .landing-frog2 ---
(function initFrogTextOrbit() {
  const ORBIT_TEXT =
    "animation - illustration - character design - storyboard - animation - illustration - character design - storyboard - ";

  function buildOrbits() {
    document.querySelectorAll(".landing-frog2").forEach((frogImg) => {
      if (frogImg.parentElement?.classList.contains("frog-orbit-stage")) return;

      const isMobile = Boolean(frogImg.closest(".mobile-canvas"));
      const radius = isMobile ? 290 : 1480;

      const stage = document.createElement("div");
      stage.className = "frog-orbit-stage";

      const tilt = document.createElement("div");
      tilt.className = "frog-orbit-tilt";

      const ring = document.createElement("div");
      ring.className = "frog-orbit-ring";

      const chars = Array.from(ORBIT_TEXT);
      const spans = chars.map((ch) => {
        const span = document.createElement("span");
        span.className = "frog-orbit-char";
        span.textContent = ch;
        ring.appendChild(span);
        return span;
      });

      tilt.appendChild(ring);
      frogImg.parentNode.insertBefore(stage, frogImg);
      stage.appendChild(frogImg);
      stage.appendChild(tilt);

      const pad = isMobile ? 2 : 10;
      const widths = spans.map((span, i) =>
        chars[i] === " " ? (isMobile ? 12 : 60) : span.offsetWidth + pad
      );
      const totalWidth = widths.reduce((sum, w) => sum + w, 0);

      let cursor = 0;
      spans.forEach((span, i) => {
        const center = cursor + widths[i] / 2;
        const angle = (center / totalWidth) * 360;
        span.style.setProperty("--a", `${angle.toFixed(2)}deg`);
        span.style.setProperty("--r", `${radius}px`);
        cursor += widths[i];
      });
    });
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(buildOrbits);
  } else {
    buildOrbits();
  }
})();

// --- 5. Infinite hover marquee for .landing-menu ---
(function initLandingMenuMarquee() {
  document.querySelectorAll(".landing-menu a").forEach((link) => {
    if (link.querySelector(".lm-marquee")) return;
    const label = link.textContent.trim();
    const repeats = 8;
    const items = Array.from({ length: repeats }, () => `<span>${label}</span>`).join("");

    link.innerHTML =
      `<span class="lm-static">${label}</span>` +
      `<span class="lm-marquee" aria-hidden="true">` +
        `<span class="lm-track">${items}${items}</span>` +
      `</span>`;
  });
})();

// --- 6. Auto-inject & sync footer across all canvases ---
document.querySelectorAll(".canvas").forEach((canvas) => {
  let footer = canvas.querySelector(".footer");
  if (!footer) {
    footer = document.createElement("div");
    footer.className = "footer";
    canvas.appendChild(footer);
  }
  footer.textContent = "© 2026 Baodeyyy. All Rights Reserved.";
  footer.setAttribute("data-convex-lens", "true");
});

// --- 7. Global click-to-copy for Gmail elements ---
(function initEmailCopy() {
  let toast = document.querySelector(".copy-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "copy-toast";
    toast.setAttribute("role", "status");
    document.body.appendChild(toast);
  }

  let hideTimer = 0;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("is-visible");
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => toast.classList.remove("is-visible"), 2000);
  }

  document.querySelectorAll(".landing-email, .contact-email, [data-copy-email]").forEach((el) => {
    el.setAttribute("role", "button");
    el.setAttribute("tabindex", "0");
    el.setAttribute("title", "Click to copy email");

    const copy = async () => {
      const email = (el.dataset.copyEmail || el.textContent).replace(/\s+/g, "").trim();
      try {
        await navigator.clipboard.writeText(email);
      } catch {
        const tmp = document.createElement("textarea");
        tmp.value = email;
        tmp.style.position = "fixed";
        tmp.style.opacity = "0";
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand("copy");
        document.body.removeChild(tmp);
      }
      showToast(`Copied ${email}`);
    };

    el.addEventListener("click", copy);
    el.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        copy();
      }
    });
  });
})();

// --- 8. Projects wavy ripple carousel (YouTube popup, 3-image gallery, GitHub links) ---
(function initProjectsCarousel() {
  const hosts = document.querySelectorAll(".projects-carousel-host");
  if (!hosts.length) return;

  const PROJECTS = [
    {
      title: "Animation for Media",
      sub: "Animation · Mixed Media",
      type: "youtube",
      yt: "https://youtu.be/QZaYiJdqJhM",
      img: "https://img.youtube.com/vi/QZaYiJdqJhM/hqdefault.jpg",
    },
    {
      title: "3D Walkcycle",
      sub: "3D Animation · Character Design",
      type: "youtube",
      yt: "https://youtu.be/E5pdSNDtqKQ",
      img: "https://img.youtube.com/vi/E5pdSNDtqKQ/hqdefault.jpg",
    },
    {
      title: "Lifted",
      sub: "Stop-Motion · Mixed Media",
      type: "youtube",
      yt: "https://youtu.be/w1RKUMpmloQ",
      img: "https://img.youtube.com/vi/w1RKUMpmloQ/hqdefault.jpg",
    },
    {
      title: "Character Design",
      sub: "Concept · Visual Dev",
      type: "gallery",
      img: "assets/Prj4-1.jpg",
      images: [
        "assets/Prj4-1.jpg",
        "assets/Prj4-2.png",
        "assets/Prj4-3.png",
      ],
    },
    {
      title: "Club Media Post",
      sub: "Campaign · Ocean Conservation",
      type: "gallery",
      img: "assets/Prj5-1.png",
      images: [
        "assets/Prj5-1.png",
        "assets/Prj5-2.png",
        "assets/Prj5-3.png",
      ],
    },
    {
      title: "Amigos 4.0",
      sub: "UI · Interactive Website",
      type: "link",
      url: "https://bao-nguyen-stu.github.io/amigos4.0-Games/",
      img: "assets/amigos.png",
    },
    {
      title: "Interactive Web-based Visualisation",
      sub: "UI · Interactive Visual",
      type: "link",
      url: "https://bao-nguyen-stu.github.io/mot-ngay-chang-nang/",
      img: "assets/motngaychangnang.png",
    },
    {
      title: "DeathFeed",
      sub: "Animatic · Character Design",
      type: "youtube",
      yt: "https://youtu.be/J51n4Kr-Q-o",
      img: "https://img.youtube.com/vi/J51n4Kr-Q-o/hqdefault.jpg",
    },
  ];

  function extractYouTubeId(input) {
    if (!input) return "";
    const m = String(input).match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : String(input).trim();
  }

  let modal = document.querySelector(".prj-video-modal");
  if (!modal) {
    modal = document.createElement("div");
    modal.className = "prj-video-modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.innerHTML = `
      <div class="prj-video-backdrop"></div>
      <div class="prj-video-dialog">
        <div class="prj-video-header">
          <div>
            <h3 class="prj-video-title"></h3>
            <p class="prj-video-sub"></p>
          </div>
          <button type="button" class="prj-video-close" aria-label="Close">&times;</button>
        </div>
        <div class="prj-video-body">
          <div class="prj-video-frame-wrap"></div>
          <div class="prj-gallery-wrap">
            <button type="button" class="prj-gallery-nav prj-gallery-prev" aria-label="Previous image">&#8249;</button>
            <img class="prj-gallery-img" alt="" draggable="false">
            <button type="button" class="prj-gallery-nav prj-gallery-next" aria-label="Next image">&#8250;</button>
            <div class="prj-gallery-dots"></div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }

  const modalTitle = modal.querySelector(".prj-video-title");
  const modalSub = modal.querySelector(".prj-video-sub");
  const videoWrap = modal.querySelector(".prj-video-frame-wrap");
  const galleryWrap = modal.querySelector(".prj-gallery-wrap");
  const galleryImg = modal.querySelector(".prj-gallery-img");
  const galleryDots = modal.querySelector(".prj-gallery-dots");

  let activeImages = [];
  let activeSlide = 0;

  function renderGallerySlide(index) {
    if (!activeImages.length) return;
    activeSlide = (index + activeImages.length) % activeImages.length;
    galleryImg.src = activeImages[activeSlide];
    galleryDots.querySelectorAll("button").forEach((dot, i) => {
      dot.classList.toggle("is-active", i === activeSlide);
    });
  }

  modal.querySelector(".prj-gallery-prev").addEventListener("click", () => renderGallerySlide(activeSlide - 1));
  modal.querySelector(".prj-gallery-next").addEventListener("click", () => renderGallerySlide(activeSlide + 1));

  // Swipe / drag support for popup image gallery (desktop & mobile)
  let swipeStartX = 0;
  let swipeStartY = 0;
  let swiping = false;

  galleryWrap.addEventListener("pointerdown", (ev) => {
    if (ev.target.closest("button")) return;
    swiping = true;
    swipeStartX = ev.clientX;
    swipeStartY = ev.clientY;
    galleryWrap.setPointerCapture(ev.pointerId);
  });

  const endGallerySwipe = (ev) => {
    if (!swiping) return;
    swiping = false;
    if (galleryWrap.hasPointerCapture(ev.pointerId)) {
      galleryWrap.releasePointerCapture(ev.pointerId);
    }
    const dx = ev.clientX - swipeStartX;
    const dy = ev.clientY - swipeStartY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      renderGallerySlide(activeSlide + (dx < 0 ? 1 : -1));
    }
  };

  galleryWrap.addEventListener("pointerup", endGallerySwipe);
  galleryWrap.addEventListener("pointercancel", () => { swiping = false; });

  function openProject(project) {
    if (project.type === "link" && project.url) {
      window.open(project.url, "_blank", "noopener,noreferrer");
      return;
    }

    modalTitle.textContent = project.title || "";
    modalSub.textContent = project.sub || "";
    videoWrap.innerHTML = "";
    modal.classList.add("is-open");

    if (project.type === "gallery") {
      videoWrap.style.display = "none";
      galleryWrap.style.display = "flex";
      activeImages = project.images || [project.img];
      galleryDots.innerHTML = "";
      activeImages.forEach((_, i) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.setAttribute("aria-label", `Image ${i + 1}`);
        dot.addEventListener("click", () => renderGallerySlide(i));
        galleryDots.appendChild(dot);
      });
      renderGallerySlide(0);
    } else {
      galleryWrap.style.display = "none";
      videoWrap.style.display = "block";
      const id = extractYouTubeId(project.yt);
      if (id) {
        const iframe = document.createElement("iframe");
        iframe.className = "prj-video-iframe";
        iframe.title = project.title || "Project video";
        iframe.allow =
          "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
        iframe.allowFullscreen = true;
        iframe.src = `https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
        videoWrap.appendChild(iframe);
      }
    }
  }

  function closeProjectModal() {
    modal.classList.remove("is-open");
    videoWrap.innerHTML = "";
  }

  modal.querySelector(".prj-video-backdrop").addEventListener("click", closeProjectModal);
  modal.querySelector(".prj-video-close").addEventListener("click", closeProjectModal);
  window.addEventListener("keydown", (ev) => {
    if (!modal.classList.contains("is-open")) return;
    if (ev.key === "Escape") closeProjectModal();
    if (galleryWrap.style.display === "flex") {
      if (ev.key === "ArrowLeft") renderGallerySlide(activeSlide - 1);
      if (ev.key === "ArrowRight") renderGallerySlide(activeSlide + 1);
    }
  });

  const CardImgTxt = window.LiquidUI && window.LiquidUI.CardImgTxt;
  const bgRef = { current: document.getElementById("bg-water") };

  class CardBoundary extends React.Component {
    constructor(props) {
      super(props);
      this.state = { failed: false };
    }
    static getDerivedStateFromError() {
      return { failed: true };
    }
    render() {
      return this.state.failed ? this.props.fallback : this.props.children;
    }
  }

  hosts.forEach((host) => {
    const isMobile = Boolean(host.closest(".mobile-canvas"));
    const stage = document.createElement("div");
    stage.className = "prj-carousel-stage";
    host.innerHTML = "";
    host.appendChild(stage);

    const cards = PROJECTS.map((item, idx) => {
      const slot = document.createElement("div");
      slot.className = "prj-carousel-slot";
      slot.dataset.index = String(idx);
      stage.appendChild(slot);

      const fallback = React.createElement(
        "div",
        { className: "CardImgTxt" },
        React.createElement("img", { src: item.img, alt: item.title, draggable: false }),
        React.createElement(
          "div",
          { className: "prj-card-overlay" },
          React.createElement("span", { className: "prj-card-title" }, item.title)
        )
      );

      if (CardImgTxt && window.React && window.ReactDOM) {
        ReactDOM.createRoot(slot).render(
          React.createElement(
            CardBoundary,
            { fallback },
            React.createElement(CardImgTxt, {
              backdropImage: bgRef,
              src: item.img,
              alt: `${item.title} — ${item.sub}`,
              title: item.title,
              subtitle: item.sub,
              hoverLabel: item.type === "link" ? "OPEN GITHUB >>" : "VIEW MORE >>",
            })
          )
        );
      } else {
        ReactDOM.createRoot(slot).render(fallback);
      }

      return slot;
    });

    const getCfg = () => {
      const isTablet =
        isMobile &&
        matchMedia("(min-width: 600px) and (max-width: 1200px) and (orientation: portrait)").matches;

      return isMobile
        ? {
            loopSpeed: isTablet ? 55 : 70,
            spacing: isTablet ? 280 : 460,
            amplitude: 10,
            ripple: 0.4,
            tilt: 2.2,
          }
        : { loopSpeed: 220, spacing: 840, amplitude: 110, ripple: 1.2, tilt: 7.5 };
    };

    let cfg = getCfg();
    window.addEventListener("resize", () => { cfg = getCfg(); });

    const p = {
      x: 0,
      dragOffset: 0,
      currentLoopSpeed: cfg.loopSpeed,
      impulseVelocity: 0,
      smoothVelocity: 0,
      isHovering: false,
      isDragging: false,
      moved: false,
      downSlot: null,
      downX: 0,
      lastPointerX: 0,
      lastPointerTime: 0,
      dragVelocity: 0,
    };

    stage.addEventListener("pointerenter", () => { p.isHovering = true; });
    stage.addEventListener("pointerleave", () => { p.isHovering = false; });

    stage.addEventListener("pointerdown", (ev) => {
      p.isDragging = true;
      p.moved = false;
      p.downSlot = ev.target.closest(".prj-carousel-slot");
      p.downX = ev.clientX;
      p.lastPointerX = ev.clientX;
      p.lastPointerTime = performance.now();
      p.dragVelocity = 0;
      p.impulseVelocity = 0;
    });

    stage.addEventListener("pointermove", (ev) => {
      if (!p.isDragging) return;
      const now = performance.now();
      const dt = Math.max(now - p.lastPointerTime, 1);
      const scale = Math.max(0.0001, currentScale);
      const dx = (ev.clientX - p.lastPointerX) / scale;

      if (!p.moved && Math.abs(ev.clientX - p.downX) > 8) {
        p.moved = true;
        stage.setPointerCapture(ev.pointerId);
      }

      if (p.moved) {
        p.dragOffset -= dx * 1.15;
        p.dragVelocity = (-dx / dt) * 1000;
      }
      p.lastPointerX = ev.clientX;
      p.lastPointerTime = now;
    });

    const endDrag = (ev) => {
      if (!p.isDragging) return;
      p.isDragging = false;
      if (stage.hasPointerCapture(ev.pointerId)) {
        stage.releasePointerCapture(ev.pointerId);
      }

      if (!p.moved && p.downSlot) {
        const project = PROJECTS[Number(p.downSlot.dataset.index)];
        if (project) openProject(project);
      } else {
        p.impulseVelocity = Math.max(Math.min(p.dragVelocity * 0.85, 4200), -4200);
      }
      p.downSlot = null;
    };
    stage.addEventListener("pointerup", endDrag);
    stage.addEventListener("pointercancel", endDrag);

    stage.addEventListener("wheel", (ev) => {
      ev.preventDefault();
      const scale = Math.max(0.0001, currentScale);
      const delta = Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY;
      p.impulseVelocity = Math.max(
        Math.min(p.impulseVelocity + (delta / scale) * 4.5, 4000),
        -4000
      );
    }, { passive: false });

    const count = cards.length;
    let lastTime = performance.now();

    function animate(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const totalWidth = count * cfg.spacing;
      const halfTrack = totalWidth / 2;

      const targetSpeed = p.isDragging ? 0 : p.isHovering ? cfg.loopSpeed * 0.15 : cfg.loopSpeed;
      p.currentLoopSpeed += (targetSpeed - p.currentLoopSpeed) * (1 - Math.exp(-5.5 * dt));

      const prevX = p.x;
      if (p.isDragging) {
        const dragApply = p.dragOffset * (1 - Math.exp(-24 * dt));
        p.x += dragApply;
        p.dragOffset -= dragApply;
      } else {
        p.x += (p.currentLoopSpeed + p.impulseVelocity) * dt;
        p.impulseVelocity *= Math.exp(-3.4 * dt);
        if (Math.abs(p.impulseVelocity) < 0.5) p.impulseVelocity = 0;
        p.dragOffset *= Math.exp(-12 * dt);
      }

      const instantVel = dt > 0 ? (p.x - prevX) / dt : 0;
      p.smoothVelocity += (instantVel - p.smoothVelocity) * (1 - Math.exp(-10 * dt));

      const excessVel = p.smoothVelocity - p.currentLoopSpeed;
      const absExcess = Math.abs(excessVel);
      const rippleDir = excessVel >= 0 ? 1 : -1;
      const normExcess = Math.min(absExcess / (isMobile ? 1200 : 3200), 1.8);

      for (let i = 0; i < count; i++) {
        const rawPos = i * cfg.spacing - p.x;
        const wrappedX = ((((rawPos + halfTrack) % totalWidth) + totalWidth) % totalWidth) - halfTrack;

        const phase = wrappedX * (isMobile ? 0.0028 : 0.0018) + p.x * (isMobile ? 0.0006 : 0.0004);
        const y =
          Math.sin(phase) * cfg.amplitude +
          Math.sin(phase * 1.5 - rippleDir * 0.8) * normExcess * (isMobile ? 18 : 150) * cfg.ripple;

        const slopeTilt = Math.cos(phase) * cfg.tilt;
        const velTilt = Math.max(Math.min(excessVel * (isMobile ? 0.004 : 0.0015), 10), -10) * (cfg.tilt / 8);
        const edgeDist = halfTrack - Math.abs(wrappedX);
        const opacity = Math.max(0, Math.min(1, edgeDist / (cfg.spacing * 0.55)));

        const el = cards[i];
        el.style.transform =
          `translate3d(calc(-50% + ${wrappedX.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px), 0) ` +
          `rotateZ(${(slopeTilt + velTilt).toFixed(2)}deg)`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = Math.round(wrappedX + 5000);
      }

      requestAnimationFrame(animate);
    }

    requestAnimationFrame(animate);
  });
})();

// --- 9. About page: 5 interactive CSS liquid-glass area icons ---
(function initAboutAreaGlassIcons() {
  function mount() {
    const thumbs = document.querySelectorAll(".area-thumb");
    if (!thumbs.length) return;

    const ORDER = ["3d", "anim", "char", "inter", "edit"];

    thumbs.forEach((thumb, idx) => {
      if (thumb.classList.contains("area-thumb--glass")) return;

      const heading = thumb.closest(".area-item")?.querySelector("h3")?.textContent?.toLowerCase() || "";
      let type = ORDER[idx % 5];
      if (heading.includes("3d")) type = "3d";
      else if (heading.includes("anim")) type = "anim";
      else if (heading.includes("char")) type = "char";
      else if (heading.includes("inter")) type = "inter";
      else if (heading.includes("edit")) type = "edit";

      thumb.classList.add("area-thumb--glass", `area-thumb--${type}`);
      thumb.innerHTML = "";

      const stage = document.createElement("div");
      stage.className = "area-glass-stage";

      if (type === "3d") {
        stage.innerHTML = `<div class="ag-3d-shadow"></div><div class="ag-orb ag-3d-sphere"></div>`;
      } else if (type === "anim") {
        stage.innerHTML = `<div class="ag-bounce-shadow"></div><div class="ag-orb ag-bounce-ball"></div>`;
      } else if (type === "char") {
        stage.innerHTML = `<div class="ag-morph-wrap"><div class="ag-morph-shape"></div></div>`;
        thumb.addEventListener("click", () => thumb.classList.toggle("is-morphing"));
      } else if (type === "inter") {
        stage.innerHTML = `<div class="ag-orb ag-avoid-orb"></div>`;
        const orb = stage.querySelector(".ag-avoid-orb");

        const dodge = (clientX, clientY) => {
          const rect = thumb.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const dx = clientX - cx;
          const dy = clientY - cy;
          const dist = Math.hypot(dx, dy) || 1;
          const maxDist = rect.width * 0.7;

          if (dist < maxDist) {
            const push = (1 - dist / maxDist) * 75 + 18;
            const tx = Math.max(-72, Math.min(72, -(dx / dist) * push));
            const ty = Math.max(-72, Math.min(72, -(dy / dist) * push));
            orb.style.transform = `translate3d(${tx.toFixed(1)}%, ${ty.toFixed(1)}%, 0) scale(0.94)`;
          }
        };

        thumb.addEventListener("pointermove", (ev) => dodge(ev.clientX, ev.clientY));
        thumb.addEventListener("pointerleave", () => { orb.style.transform = ""; });
        thumb.addEventListener("pointerdown", () => {
          const a = Math.random() * Math.PI * 2;
          orb.style.transform = `translate3d(${(Math.cos(a) * 65).toFixed(1)}%, ${(Math.sin(a) * 65).toFixed(1)}%, 0)`;
        });
      } else if (type === "edit") {
        stage.innerHTML = `<div class="ag-edit-track"><div class="ag-orb ag-edit-orb"></div></div>`;
      }

      thumb.appendChild(stage);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
