(() => {
  const LANG_PREF_KEY = "site-lang";
  const GEO_CACHE_KEY = "site-country-code";
  const GEO_CACHE_TTL = 7 * 24 * 60 * 60 * 1000;
  const pageName = window.location.pathname.split("/").pop() || "index.html";
  const isZh = document.documentElement.lang.toLowerCase().startsWith("zh") || window.location.pathname.includes("/zh/");
  const currentLang = isZh ? "zh" : "en";
  const switchHref = isZh ? `../${pageName}${window.location.hash}` : `./zh/${pageName}${window.location.hash}`;

  document.body.classList.toggle("is-zh", isZh);

  const getStoredLang = () => {
    try {
      return localStorage.getItem(LANG_PREF_KEY);
    } catch (_error) {
      return null;
    }
  };

  const setStoredLang = (lang) => {
    try {
      localStorage.setItem(LANG_PREF_KEY, lang);
    } catch (_error) {
      // Links still work when storage is unavailable.
    }
  };

  const preferredFromUrl = new URLSearchParams(window.location.search).get("lang");
  if (preferredFromUrl === "zh" || preferredFromUrl === "en") {
    setStoredLang(preferredFromUrl);
  }

  const interiorLanguage = document.querySelector(".interior-language");
  if (interiorLanguage) {
    const updateLanguageHref = () => {
      interiorLanguage.href = (interiorLanguage.dataset.langHref || (isZh ? `../${pageName}` : `./zh/${pageName}`)) + window.location.hash;
    };
    updateLanguageHref();
    window.addEventListener("hashchange", updateLanguageHref);
    interiorLanguage.addEventListener("click", () => setStoredLang(isZh ? "en" : "zh"));
  }

  const headerInner = document.querySelector(".header-inner");
  if (headerInner && !document.querySelector(".lang-toggle")) {
    const controls = document.createElement("div");
    controls.className = "header-controls";

    const toggle = document.createElement("a");
    toggle.className = "lang-toggle";
    toggle.textContent = isZh ? "EN" : "中文";
    toggle.href = switchHref;
    toggle.setAttribute("aria-label", isZh ? "Switch to English" : "切换到中文");
    toggle.setAttribute("title", isZh ? "Switch to English" : "切换到中文");
    toggle.addEventListener("click", () => {
      setStoredLang(isZh ? "en" : "zh");
    });

    controls.append(toggle);
    headerInner.append(controls);
  }

  const readCachedCountry = () => {
    try {
      const cached = JSON.parse(localStorage.getItem(GEO_CACHE_KEY) || "null");
      if (!cached || !cached.country || Date.now() - cached.time > GEO_CACHE_TTL) {
        return null;
      }
      return cached.country;
    } catch (_error) {
      return null;
    }
  };

  const writeCachedCountry = (country) => {
    try {
      localStorage.setItem(GEO_CACHE_KEY, JSON.stringify({ country, time: Date.now() }));
    } catch (_error) {
      // Country caching is only an optimization.
    }
  };

  const fetchWithTimeout = async (url, options = {}) => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 1600);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } finally {
      window.clearTimeout(timer);
    }
  };

  const detectCountry = async () => {
    const cached = readCachedCountry();
    if (cached) {
      return cached;
    }

    try {
      const hostname = window.location.hostname;
      const isLocalPreview = ["localhost", "127.0.0.1"].includes(hostname);
      if (isLocalPreview) return null;
      const isCloudflareHost = [".pages.dev", ".workers.dev", ".trycloudflare.com"].some((suffix) =>
        hostname.endsWith(suffix),
      );
      if (isCloudflareHost) {
        const trace = await fetchWithTimeout("/cdn-cgi/trace", { cache: "no-store" });
        if (trace.ok) {
          const body = await trace.text();
          const match = body.match(/^loc=([A-Z]{2})$/m);
          if (match) {
            writeCachedCountry(match[1]);
            return match[1];
          }
        }
      }
    } catch (_error) {
      // /cdn-cgi/trace is available only when deployed behind Cloudflare.
    }

    const language = navigator.language || "";
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    return language.toLowerCase().includes("zh-cn") || timezone === "Asia/Shanghai" ? "CN" : null;
  };

  const redirectToLanguage = (lang) => {
    if (lang === currentLang) {
      return;
    }
    const target = lang === "zh" ? `./zh/${pageName}` : `../${pageName}`;
    window.location.replace(`${target}${window.location.hash}`);
  };

  const applyDefaultLanguage = async () => {
    const storedLang = getStoredLang();
    if (storedLang === "zh" || storedLang === "en") {
      redirectToLanguage(storedLang);
      return;
    }
    if (preferredFromUrl === "zh" || preferredFromUrl === "en") {
      redirectToLanguage(preferredFromUrl);
      return;
    }

    const country = await detectCountry();
    if (country === "CN" && currentLang !== "zh") {
      window.location.replace(`./zh/${pageName}${window.location.hash}`);
    }
  };

  if (window.location.protocol === "http:" || window.location.protocol === "https:") {
    applyDefaultLanguage();
  }

  const yearEls = document.querySelectorAll(".js-year");
  yearEls.forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });

  const current = pageName;
  const navLinks = document.querySelectorAll(".top-nav a[data-page]");
  navLinks.forEach((link) => {
    const page = link.getAttribute("data-page");
    if (page === current || (current === "" && page === "index.html")) {
      link.classList.add("is-active");
      link.setAttribute("aria-current", "page");
    }
  });

  const progressBar = document.querySelector(".scroll-progress");
  const updateProgress = () => {
    if (!progressBar) {
      return;
    }
    const doc = document.documentElement;
    const scrollable = doc.scrollHeight - window.innerHeight;
    const ratio = scrollable > 0 ? window.scrollY / scrollable : 0;
    progressBar.style.transform = `scaleX(${Math.min(Math.max(ratio, 0), 1)})`;
  };

  updateProgress();
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress);

  const revealEls = Array.from(document.querySelectorAll(".reveal"));
  revealEls.forEach((el, index) => {
    el.style.setProperty("--reveal-delay", `${index * 70}ms`);
  });

  if (revealEls.length > 0) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) {
            return;
          }
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -10% 0px" }
    );

    revealEls.forEach((el) => revealObserver.observe(el));
  }

  document.querySelectorAll("[data-umap-viewer]").forEach((viewer) => {
    const frame = viewer.querySelector("iframe");
    const resetButton = viewer.querySelector(".js-umap-reset");
    const fullscreenButton = viewer.querySelector(".js-umap-fullscreen");
    const legendButton = viewer.querySelector(".js-umap-legend");
    let legendVisible = false;
    resetButton?.addEventListener("click", () => frame?.contentWindow?.postMessage({ type: "umap-reset-view" }, window.location.origin));
    legendButton?.addEventListener("click", () => {
      legendVisible = !legendVisible;
      legendButton.setAttribute("aria-pressed", String(legendVisible));
      legendButton.textContent = legendVisible
        ? (isZh ? "隐藏图例" : "Hide legend")
        : (isZh ? "显示图例" : "Show legend");
      frame?.contentWindow?.postMessage({ type: "umap-set-legend", visible: legendVisible }, window.location.origin);
    });

    fullscreenButton?.addEventListener("click", async () => {
      if (document.fullscreenElement) { await document.exitFullscreen(); return; }
      await viewer.requestFullscreen?.();
    });
    window.addEventListener("message", (event) => {
      if (event.origin !== window.location.origin || event.source !== frame?.contentWindow) {
        return;
      }
      if (event.data?.type === "umap-ready") {
        frame.contentWindow.postMessage({ type: "umap-set-legend", visible: legendVisible }, window.location.origin);
      }
    });

    document.addEventListener("fullscreenchange", () => {
      if (fullscreenButton) fullscreenButton.textContent = document.fullscreenElement ? (isZh ? "退出全屏" : "Exit full screen") : (isZh ? "全屏查看" : "Full screen");
      frame?.contentWindow?.postMessage({ type: "umap-resize" }, window.location.origin);
    });
  });

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) {
    return;
  }

  const reactiveBlocks = document.querySelectorAll(".hero, .page-hero, .section-shell");
  reactiveBlocks.forEach((block) => {
    block.addEventListener("pointermove", (event) => {
      const rect = block.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      block.style.setProperty("--mx", `${x}%`);
      block.style.setProperty("--my", `${y}%`);
    });

    block.addEventListener("pointerleave", () => {
      block.style.setProperty("--mx", "50%");
      block.style.setProperty("--my", "50%");
    });
  });
})();

(() => {
  const body = document.body;
  if (!body.classList.contains("landing-body")) {
    return;
  }

  body.classList.add("js");

  const opening = document.querySelector("[data-opening]");
  const openingKey = "xin-opening-seen";
  const finishOpening = () => opening?.classList.add("is-done");
  let hasSeenOpening = false;
  try {
    hasSeenOpening = sessionStorage.getItem(openingKey) === "1";
    sessionStorage.setItem(openingKey, "1");
  } catch (_error) {
    // The shortened intro still works when session storage is unavailable.
  }
  if (hasSeenOpening) {
    finishOpening();
  } else {
    document.querySelector("[data-opening-skip]")?.addEventListener("click", finishOpening);
    window.setTimeout(finishOpening, 2200);
  }

  const header = document.querySelector(".landing-header");
  if (header && !header.querySelector(".landing-lang, .interior-language")) {
    const isZh = document.documentElement.lang.toLowerCase().startsWith("zh");
    const languageLink = document.createElement("a");
    languageLink.className = "landing-lang";
    languageLink.href = isZh ? "../index.html?lang=en" : "./zh/index.html?lang=zh";
    languageLink.textContent = isZh ? "EN" : "中文";
    languageLink.setAttribute("aria-label", isZh ? "Switch to English" : "切换到中文");
    languageLink.addEventListener("click", () => {
      try {
        localStorage.setItem("site-lang", isZh ? "en" : "zh");
      } catch (_error) {
        // The language link still works if storage is disabled.
      }
    });
    header.append(languageLink);
  }

  const canvas = document.querySelector("#cell-field");
  if (!(canvas instanceof HTMLCanvasElement)) {
    return;
  }

  const context = canvas.getContext("2d", { alpha: true });
  if (!context) {
    return;
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pointer = { x: -1000, y: -1000, active: false };
  const hero = canvas.closest(".landing-hero");
  let canvasVisible = true;
  let width = 0;
  let height = 0;
  let scale = 1;
  let nodes = [];
  let animationFrame = 0;
  let lastFrame = 0;

  const createNodes = () => {
    const count = Math.min(72, Math.max(28, Math.round((width * height) / 18000)));
    nodes = Array.from({ length: count }, (_, index) => {
      const major = index < 4;
      const positions = [
        [0.73, 0.43, 58, "coral"],
        [0.86, 0.27, 31, "mint"],
        [0.63, 0.72, 24, "ivory"],
        [0.91, 0.68, 20, "coral"]
      ];
      const preset = positions[index];
      return {
        x: major ? width * preset[0] : Math.random() * width,
        y: major ? height * preset[1] : Math.random() * height,
        homeX: major ? width * preset[0] : null,
        homeY: major ? height * preset[1] : null,
        vx: (Math.random() - 0.5) * (major ? 0.08 : 0.22),
        vy: (Math.random() - 0.5) * (major ? 0.08 : 0.22),
        radius: major ? preset[2] : 1.2 + Math.random() * 3.2,
        tone: major ? preset[3] : (Math.random() > 0.78 ? "coral" : Math.random() > 0.35 ? "mint" : "ivory"),
        phase: Math.random() * Math.PI * 2,
        major
      };
    });
  };

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    scale = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    createNodes();
  };

  const nodeColor = (tone, alpha) => {
    if (tone === "coral") return `rgba(255, 107, 87, ${alpha})`;
    if (tone === "mint") return `rgba(149, 229, 193, ${alpha})`;
    return `rgba(241, 239, 231, ${alpha})`;
  };

  const drawCell = (node, time) => {
    const pulse = Math.sin(time * 0.001 + node.phase) * 0.06 + 1;
    const radius = node.radius * pulse;

    if (node.major) {
      context.beginPath();
      context.arc(node.x, node.y, radius * 1.38, 0, Math.PI * 2);
      context.strokeStyle = nodeColor(node.tone, 0.11);
      context.lineWidth = 1;
      context.stroke();

      context.beginPath();
      context.arc(node.x, node.y, radius, 0, Math.PI * 2);
      context.fillStyle = nodeColor(node.tone, 0.07);
      context.fill();
      context.strokeStyle = nodeColor(node.tone, 0.46);
      context.stroke();

      context.beginPath();
      context.arc(node.x - radius * 0.13, node.y + radius * 0.08, radius * 0.34, 0, Math.PI * 2);
      context.fillStyle = nodeColor(node.tone, 0.3);
      context.fill();

      for (let index = 0; index < 8; index += 1) {
        const angle = node.phase + index * (Math.PI / 4) + time * 0.00005;
        context.beginPath();
        context.arc(
          node.x + Math.cos(angle) * radius * 0.64,
          node.y + Math.sin(angle) * radius * 0.64,
          Math.max(1, radius * 0.045),
          0,
          Math.PI * 2
        );
        context.fillStyle = nodeColor(node.tone, 0.48);
        context.fill();
      }
      return;
    }

    context.beginPath();
    context.arc(node.x, node.y, radius, 0, Math.PI * 2);
    context.fillStyle = nodeColor(node.tone, node.tone === "ivory" ? 0.34 : 0.58);
    context.fill();
  };

  const render = (time = 0) => {
    const delta = Math.min(2, Math.max(0.4, (time - lastFrame) / 16.67 || 1));
    lastFrame = time;
    context.clearRect(0, 0, width, height);

    const connectionDistance = width < 700 ? 92 : 132;
    for (let first = 0; first < nodes.length; first += 1) {
      for (let second = first + 1; second < nodes.length; second += 1) {
        const a = nodes[first];
        const b = nodes[second];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const distance = Math.hypot(dx, dy);
        if (distance > connectionDistance) continue;
        context.beginPath();
        context.moveTo(a.x, a.y);
        context.lineTo(b.x, b.y);
        context.strokeStyle = `rgba(149, 229, 193, ${(1 - distance / connectionDistance) * 0.16})`;
        context.lineWidth = 0.7;
        context.stroke();
      }
    }

    nodes.forEach((node) => {
      if (!reducedMotion) {
        if (node.major) {
          node.vx += (node.homeX - node.x) * 0.000015;
          node.vy += (node.homeY - node.y) * 0.000015;
        }
        if (pointer.active) {
          const dx = node.x - pointer.x;
          const dy = node.y - pointer.y;
          const distance = Math.max(30, Math.hypot(dx, dy));
          if (distance < 180) {
            const force = (1 - distance / 180) * (node.major ? 0.012 : 0.045);
            node.vx += (dx / distance) * force;
            node.vy += (dy / distance) * force;
          }
        }
        node.vx *= 0.995;
        node.vy *= 0.995;
        node.x += node.vx * delta;
        node.y += node.vy * delta;
        if (node.x < -70) node.x = width + 70;
        if (node.x > width + 70) node.x = -70;
        if (node.y < -70) node.y = height + 70;
        if (node.y > height + 70) node.y = -70;
      }
      drawCell(node, time);
    });

    if (!reducedMotion && canvasVisible && !document.hidden) {
      animationFrame = window.requestAnimationFrame(render);
    }
  };

  hero?.addEventListener("pointermove", (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
    pointer.active = true;
  });
  hero?.addEventListener("pointerleave", () => { pointer.active = false; });
  window.addEventListener("resize", resize, { passive: true });

  const syncAnimation = () => {
    window.cancelAnimationFrame(animationFrame);
    if (!reducedMotion && canvasVisible && !document.hidden) {
      lastFrame = performance.now();
      animationFrame = window.requestAnimationFrame(render);
    }
  };

  const canvasObserver = new IntersectionObserver(([entry]) => {
    const nextVisible = Boolean(entry?.isIntersecting);
    if (nextVisible === canvasVisible) return;
    canvasVisible = nextVisible;
    syncAnimation();
  }, { rootMargin: "120px" });
  canvasObserver.observe(canvas);

  document.addEventListener("visibilitychange", syncAnimation);

  resize();
  render(performance.now());
})();


(() => {
  const body = document.body;
  if (!body.classList.contains("landing-body")) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const header = document.querySelector(".landing-header");

  const updateHeader = () => header?.classList.toggle("is-scrolled", window.scrollY > 40);
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  const countElements = Array.from(document.querySelectorAll("[data-count]"));
  const animateCount = (element) => {
    if (element.dataset.counted === "true") return;
    element.dataset.counted = "true";
    const target = Number(element.dataset.count);
    const decimals = Number(element.dataset.decimals || 0);
    const suffix = element.dataset.suffix || "";
    if (!Number.isFinite(target) || reducedMotion) {
      element.textContent = target.toFixed(decimals) + suffix;
      return;
    }

    const duration = 1050;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      element.textContent = (target * eased).toFixed(decimals) + suffix;
      if (progress < 1) window.requestAnimationFrame(tick);
    };
    window.requestAnimationFrame(tick);
  };

  const countObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const opening = document.querySelector("[data-opening]:not(.is-done)");
      window.setTimeout(() => animateCount(entry.target), opening ? 1450 : 0);
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.55 });
  countElements.forEach((element) => countObserver.observe(element));

  if (!finePointer || reducedMotion) return;

  const cursor = document.createElement("div");
  cursor.className = "cursor-orb";
  cursor.setAttribute("aria-hidden", "true");
  body.append(cursor);

  let cursorFrame = 0;
  let cursorX = -500;
  let cursorY = -500;
  window.addEventListener("pointermove", (event) => {
    cursorX = event.clientX;
    cursorY = event.clientY;
    cursor.classList.add("is-active");
    if (cursorFrame) return;
    cursorFrame = window.requestAnimationFrame(() => {
      cursor.style.setProperty("--cursor-x", cursorX + "px");
      cursor.style.setProperty("--cursor-y", cursorY + "px");
      cursorFrame = 0;
    });
  }, { passive: true });
  document.documentElement.addEventListener("mouseleave", () => cursor.classList.remove("is-active"));

  document.querySelectorAll(".research-card, .proof-card").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width;
      const py = (event.clientY - rect.top) / rect.height;
      card.style.setProperty("--tilt-x", (0.5 - py) * 4 + "deg");
      card.style.setProperty("--tilt-y", (px - 0.5) * 4 + "deg");
      card.style.setProperty("--spot-x", px * 100 + "%");
      card.style.setProperty("--spot-y", py * 100 + "%");
    });
    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--tilt-x", "0deg");
      card.style.setProperty("--tilt-y", "0deg");
    });
  });
})();


(() => {
  // Homepage atlas: 32,000 real cells from files/umap/atlas_points.csv, packed as int16 xyz + uint8 subtype.
  const containers = document.querySelectorAll("[data-atlas-preview]");
  if (!containers.length) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isZh = document.documentElement.lang.toLowerCase().startsWith("zh");
  const names = isZh
    ? { T_NK: "T / NK", B: "B 细胞", Plasma: "浆细胞", MonoMac: "单核 / 巨噬", DC: "树突状", Gran: "粒细胞 / 肥大", FibMural: "成纤维 / 壁细胞", EC: "内皮" }
    : { T_NK: "T / NK", B: "B cell", Plasma: "Plasma", MonoMac: "Mono / Mac", DC: "Dendritic", Gran: "Granulocyte / Mast", FibMural: "Fibroblast / Mural", EC: "Endothelial" };

  const VERTEX = `
    attribute vec3 position; attribute vec3 color;
    uniform vec2 angles; uniform vec2 fit; uniform float size; uniform float lift;
    varying vec4 tint;
    void main() {
      float ca = cos(angles.x), sa = sin(angles.x), ce = cos(angles.y), se = sin(angles.y);
      vec2 p = vec2(ca * position.x - sa * position.y, sa * position.x + ca * position.y);
      float depth = p.y * ce - position.z * se;
      float zoom = 1.0 / (1.0 + depth * 0.22);
      gl_Position = vec4(p.x * fit.x * zoom, (position.z * ce + p.y * se) * fit.y * zoom + lift, depth * 0.4, 1.0);
      gl_PointSize = size * zoom;
      tint = vec4(color, 0.8 - depth * 0.22);
    }`;
  const FRAGMENT = `
    precision mediump float; varying vec4 tint;
    void main() {
      if (length(gl_PointCoord - 0.5) > 0.5) discard;
      gl_FragColor = vec4(tint.rgb * tint.a, tint.a);
    }`;

  const start = async (container) => {
    const canvas = container.querySelector("canvas");
    const base = container.dataset.atlasPreview;
    const gl = canvas.getContext("webgl", { alpha: true, antialias: false });
    if (!gl) throw new Error("WebGL unavailable");

    const [meta, buffer] = await Promise.all([
      fetch(`${base}.json`).then((response) => response.ok ? response.json() : Promise.reject(new Error("atlas metadata"))),
      fetch(`${base}.bin`).then((response) => response.ok ? response.arrayBuffer() : Promise.reject(new Error("atlas points"))),
    ]);
    const count = meta.count;
    const positions = new Int16Array(buffer, 0, count * 3);
    const subtypes = new Uint8Array(buffer, count * 6, count);
    const palette = meta.colors.map((hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)));
    const colors = new Uint8Array(count * 3);
    subtypes.forEach((subtype, index) => colors.set(palette[subtype], index * 3));

    const program = gl.createProgram();
    [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]].forEach(([type, source]) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    });
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("atlas shader");
    gl.useProgram(program);
    [["position", positions, gl.SHORT], ["color", colors, gl.UNSIGNED_BYTE]].forEach(([name, data, type]) => {
      const location = gl.getAttribLocation(program, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, 3, type, true, 0, 0);
    });
    const uniforms = Object.fromEntries(["angles", "fit", "size", "lift"].map((name) => [name, gl.getUniformLocation(program, name)]));
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // Anchors are ordered by population size, so larger groups keep their label on overlap.
    const labels = meta.anchors.map(([key, ...anchor]) => {
      const element = document.createElement("div");
      element.className = "atlas-label";
      element.textContent = names[key] || key;
      container.append(element);
      return { element, anchor, width: 0, height: 0 };
    });

    let azimuth = 0.7;
    let elevation = 0.42;
    let width = 1;
    let height = 1;
    let fit = [1, 1];
    let lift = 0;
    let visible = true;
    let dragging = null;
    let frame = 0;
    let previous = 0;

    const placeLabels = () => {
      const [ca, sa, ce, se] = [Math.cos(azimuth), Math.sin(azimuth), Math.cos(elevation), Math.sin(elevation)];
      const placed = [];
      labels
        .map((label) => {
          const [x, y, z] = label.anchor;
          const px = ca * x - sa * y;
          const py = sa * x + ca * y;
          const depth = py * ce - z * se;
          const zoom = 1 / (1 + depth * 0.22);
          return {
            label,
            left: (px * fit[0] * zoom + 1) * width / 2 - label.width / 2,
            top: (1 - lift - (z * ce + py * se) * fit[1] * zoom) * height / 2 - label.height / 2,
          };
        })
        .forEach((item) => {
          const { label } = item;
          const left = Math.min(Math.max(item.left, 22), width - label.width - 22);
          const top = Math.min(Math.max(item.top, 22), height - label.height - 60);
          const overlaps = placed.some((other) =>
            left < other.left + other.width + 5 && left + label.width + 5 > other.left &&
            top < other.top + other.height + 5 && top + label.height + 5 > other.top);
          label.element.style.transform = `translate(${left}px, ${top}px)`;
          label.element.style.opacity = overlaps ? "0" : "1";
          if (!overlaps) placed.push({ left, top, width: label.width, height: label.height });
        });
    };

    const draw = () => {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(uniforms.angles, azimuth, elevation);
      gl.uniform2f(uniforms.fit, fit[0], fit[1]);
      gl.uniform1f(uniforms.lift, lift);
      gl.uniform1f(uniforms.size, 1.9 * canvas.width / width);
      gl.drawArrays(gl.POINTS, 0, count);
      placeLabels();
    };

    const spinning = () => !reducedMotion && visible && !document.hidden && !dragging;
    const tick = (time) => {
      if (!spinning()) return;
      azimuth += Math.min(60, time - previous) * 0.00012;
      previous = time;
      draw();
      frame = window.requestAnimationFrame(tick);
    };
    const sync = () => {
      window.cancelAnimationFrame(frame);
      previous = performance.now();
      if (spinning()) frame = window.requestAnimationFrame(tick);
    };

    new ResizeObserver(() => {
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, container.clientWidth);
      height = Math.max(1, container.clientHeight);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const span = Math.min(width, height - 60) * 0.7;
      lift = 60 / height; // keeps the points clear of the caption
      fit = [span / width, span / height];
      labels.forEach((label) => {
        label.width = label.element.offsetWidth;
        label.height = label.element.offsetHeight;
      });
      draw();
    }).observe(container);

    container.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      dragging = { id: event.pointerId, x: event.clientX, y: event.clientY };
      container.setPointerCapture(event.pointerId);
    });
    container.addEventListener("pointermove", (event) => {
      if (dragging?.id !== event.pointerId) return;
      azimuth += (event.clientX - dragging.x) * 0.008;
      if (event.pointerType === "mouse") {
        elevation = Math.min(1.3, Math.max(-1.3, elevation + (event.clientY - dragging.y) * 0.006));
      }
      dragging.x = event.clientX;
      dragging.y = event.clientY;
      draw();
    });
    ["pointerup", "pointercancel"].forEach((type) => container.addEventListener(type, () => {
      dragging = null;
      sync();
    }));
    canvas.addEventListener("webglcontextlost", () => { visible = false; sync(); });
    document.addEventListener("visibilitychange", sync);
    new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      sync();
    }).observe(container);

    container.classList.add("is-ready");
    sync();
  };

  // Points are fetched only when the card is close to the viewport.
  const loader = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    loader.unobserve(entry.target);
    start(entry.target).catch(() => entry.target.classList.add("is-unavailable"));
  }), { rootMargin: "400px" });
  containers.forEach((container) => loader.observe(container));
})();
