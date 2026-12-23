(() => {
  const LANG_PREF_KEY = "site-lang";
  const GEO_CACHE_KEY = "site-country-code";
  const GEO_CACHE_TTL = 7 * 24 * 60 * 60 * 1000;
  const pageName = window.location.pathname.split("/").pop() || "index.html";
  const isZh = document.documentElement.lang.toLowerCase().startsWith("zh") || window.location.pathname.includes("/zh/");
  const currentLang = isZh ? "zh" : "en";
  // Blog documents sit one folder deeper: /blog/x.html and /zh/blog/x.html.
  const inBlog = /\/blog\/[^/]*$/.test(window.location.pathname);
  const otherLangPage = inBlog
    ? (isZh ? `../../blog/${pageName}` : `../zh/blog/${pageName}`)
    : (isZh ? `../${pageName}` : `./zh/${pageName}`);
  const switchHref = `${otherLangPage}${window.location.hash}`;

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
      interiorLanguage.href = (interiorLanguage.dataset.langHref || otherLangPage) + window.location.hash;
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
    window.location.replace(`${otherLangPage}${window.location.hash}`);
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
      window.location.replace(`${otherLangPage}${window.location.hash}`);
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
  // Stagger only among neighbours, so content low on the page does not arrive late.
  revealEls.forEach((el) => {
    const siblings = Array.from(el.parentElement.children).filter((child) => child.classList.contains("reveal"));
    el.style.setProperty("--reveal-delay", `${Math.min(siblings.indexOf(el), 3) * 70}ms`);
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
      const progress = Math.min(1, Math.max(0, now - start) / duration);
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

  document.querySelectorAll(".research-card").forEach((card) => {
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
  // Collapsible navigation for narrow screens. Without JavaScript the links stay in the header row.
  const header = document.querySelector(".landing-header");
  const nav = header?.querySelector(".landing-nav");
  if (!nav) return;
  const isZh = document.documentElement.lang.toLowerCase().startsWith("zh");
  const button = document.createElement("button");
  nav.id = nav.id || "site-menu";
  button.type = "button";
  button.className = "nav-toggle";
  button.setAttribute("aria-controls", nav.id);
  const setOpen = (open) => {
    header.classList.toggle("is-menu-open", open);
    button.setAttribute("aria-expanded", String(open));
    button.textContent = open ? (isZh ? "关闭" : "Close") : (isZh ? "菜单" : "Menu");
  };
  setOpen(false);
  header.classList.add("has-menu");
  nav.before(button);
  button.addEventListener("click", () => setOpen(!header.classList.contains("is-menu-open")));
  nav.addEventListener("click", (event) => { if (event.target.closest("a")) setOpen(false); });
  document.addEventListener("click", (event) => { if (!header.contains(event.target)) setOpen(false); });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !header.classList.contains("is-menu-open")) return;
    setOpen(false);
    button.focus();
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
    attribute vec3 position; attribute vec3 color; attribute float group;
    uniform vec2 angles; uniform vec2 fit; uniform float size; uniform float gather; uniform vec4 emphasis;
    varying vec4 tint;
    float hash(vec3 p) { return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 4375.85); }
    void main() {
      // Cells drift in from a loose shell and settle at their UMAP position.
      float seed = hash(position);
      float arrive = smoothstep(0.0, 1.0, clamp(gather * 1.6 - seed * 0.6, 0.0, 1.0));
      vec3 shell = normalize(vec3(hash(position.yzx), hash(position.zxy), seed) - 0.5) * (0.75 + 0.35 * seed);
      vec3 cell = mix(shell, position, arrive);
      float weight = group < 0.5 ? emphasis.x : group < 1.5 ? emphasis.y : group < 2.5 ? emphasis.z : emphasis.w;
      float ca = cos(angles.x), sa = sin(angles.x), ce = cos(angles.y), se = sin(angles.y);
      vec2 p = vec2(ca * cell.x - sa * cell.y, sa * cell.x + ca * cell.y);
      float depth = p.y * ce - cell.z * se;
      float zoom = 1.0 / (1.0 + depth * 0.22);
      gl_Position = vec4(p.x * fit.x * zoom, ((cell.z * ce + p.y * se) * zoom + 0.19) * fit.y, depth * 0.4, 1.0);
      gl_PointSize = size * zoom * (0.8 + 0.2 * weight);
      tint = vec4(color, (0.8 - depth * 0.22) * weight * (0.25 + 0.75 * arrive));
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
    // One hue per group (styles.css), shifted by lineage, then lightened or darkened a little by subtype.
    const style = getComputedStyle(document.documentElement);
    const rgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
    const mix = (from, to, amount) => from.map((value, at) => value + (to[at] - value) * amount);
    const tones = ["tnk", "myeloid", "blin", "stroma"].map((name) => rgb(style.getPropertyValue(`--group-${name}`).trim()));
    const LINEAGES = {
      CD8T: [0], CD4T: [0, "#8fe08a", 0.55], NKILC: [0, "#2b7fb0", 0.45],
      MonoMac: [1], Gran: [1, "#ffe08a", 0.6], DC: [1, "#a8431f", 0.55],
      B: [2], Plasma: [2, "#a56be0", 0.6], FibMural: [3], EC: [3, "#ffae8c", 0.55],
    };
    const seen = {};
    const palette = meta.lineage.map((index) => {
      const name = meta.lineages[index];
      const [group, shift, amount] = LINEAGES[name];
      const step = seen[name] = (seen[name] || 0) + 1;
      const base = shift ? mix(tones[group], rgb(shift), amount) : tones[group];
      return { group, color: mix(base, step % 2 ? [255, 255, 255] : [7, 17, 15], (step * 5 % 7) * 0.045) };
    });
    const colors = new Uint8Array(count * 3);
    const groups = new Uint8Array(count);
    subtypes.forEach((subtype, index) => {
      colors.set(palette[subtype].color, index * 3);
      groups[index] = palette[subtype].group;
    });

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
    [["position", positions, gl.SHORT, 3, true], ["color", colors, gl.UNSIGNED_BYTE, 3, true], ["group", groups, gl.UNSIGNED_BYTE, 1, false]].forEach(([name, data, type, size, normalized]) => {
      const location = gl.getAttribLocation(program, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, type, normalized, 0, 0);
    });
    const uniforms = Object.fromEntries(["angles", "fit", "size", "gather", "emphasis"].map((name) => [name, gl.getUniformLocation(program, name)]));
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // Anchors are ordered by population size, so larger groups keep their label on overlap.
    const labels = meta.anchors.map(([key, ...anchor]) => {
      const element = document.createElement("div");
      element.className = "atlas-label";
      element.textContent = names[key] || key;
      container.append(element);
      return { element, anchor, group: { T_NK: 0, MonoMac: 1, Gran: 1, DC: 1, B: 2, Plasma: 2 }[key] ?? 3, width: 0, height: 0 };
    });

    let azimuth = 0.7;
    let elevation = 0.42;
    let width = 1;
    let height = 1;
    let fit = [1, 1];
    let visible = true;
    let dragging = null;
    let frame = 0;
    let previous = 0;
    let gather = reducedMotion ? 1 : 0;
    let focus = null;
    const emphasis = [1, 1, 1, 1];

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
            top: (1 - ((z * ce + py * se) * zoom + 0.19) * fit[1]) * height / 2 - label.height / 2,
          };
        })
        .forEach((item) => {
          const { label } = item;
          if (gather < 0.8 || (focus !== null && label.group !== focus)) {
            label.element.style.opacity = "0";
            return;
          }
          const left = Math.min(Math.max(item.left, 4), width - label.width - 4);
          const top = Math.min(Math.max(item.top, 4), height - label.height - 4);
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
      gl.uniform1f(uniforms.size, 1.9 * canvas.width / width);
      gl.uniform1f(uniforms.gather, gather);
      gl.uniform4fv(uniforms.emphasis, emphasis);
      gl.drawArrays(gl.POINTS, 0, count);
      placeLabels();
    };

    const spinning = () => !reducedMotion && visible && !document.hidden && !dragging;
    const tick = (time) => {
      if (!spinning()) return;
      const elapsed = Math.min(60, Math.max(0, time - previous));
      azimuth += elapsed * 0.00012;
      if (gather < 1 && !document.querySelector("[data-opening]:not(.is-done)")) gather = Math.min(1, gather + elapsed / 2400);
      emphasis.forEach((value, index) => {
        emphasis[index] += ((focus === null || focus === index ? 1 : 0.1) - value) * Math.min(1, elapsed / 140);
      });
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
      // Limits measured over a full turn; the 0.19 shift centres the cloud vertically.
      const span = Math.min(width * 0.82, height * 0.76);
      fit = [span / width, span / height];
      labels.forEach((label) => {
        label.width = label.element.offsetWidth;
        label.height = label.element.offsetHeight;
      });
      draw();
    }).observe(container);

    const legend = container.parentElement.querySelector(".atlas-legend");
    const buttons = Array.from(legend?.querySelectorAll("[data-atlas-group]") || []);
    const highlight = (group) => {
      focus = group;
      buttons.forEach((button) => button.setAttribute("aria-pressed", String(Number(button.dataset.atlasGroup) === group)));
      if (!reducedMotion) return;
      emphasis.forEach((_value, index) => { emphasis[index] = group === null || group === index ? 1 : 0.1; });
      draw();
    };
    buttons.forEach((button) => button.addEventListener("click", () => {
      const group = Number(button.dataset.atlasGroup);
      highlight(focus === group ? null : group);
    }));
    if (legend) legend.hidden = false;

    container.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      gather = 1;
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

(() => {
  // Project diagrams play while on screen; the lineage chart highlights the group under the pointer.
  const live = new IntersectionObserver((entries) => entries.forEach((entry) => {
    entry.target.classList.toggle("is-live", entry.isIntersecting);
  }), { threshold: 0.35 });
  document.querySelectorAll("[data-diagram]").forEach((diagram) => live.observe(diagram));

  document.querySelectorAll("[data-lineage-chart]").forEach((chart) => {
    const parts = Array.from(chart.querySelectorAll("[data-group]"));
    const highlight = (group) => {
      if (group) chart.dataset.focus = group;
      else delete chart.dataset.focus;
      parts.forEach((part) => part.classList.toggle("is-focus", part.dataset.group === group));
    };
    chart.addEventListener("pointerover", (event) => highlight(event.target.closest("[data-group]")?.dataset.group));
    chart.addEventListener("pointerleave", () => highlight());
  });
})();
