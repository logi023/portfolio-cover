import { initWater } from "./water";
export function initMain(projects) {
  const controller = new AbortController();
  const { signal } = controller;
  const listen = (target, event, handler, options = {}) =>
    target.addEventListener(event, handler, { ...options, signal });
  let scrollFrame = 0;
  const $ = (q) => document.querySelector(q),
    all = (q) => [...document.querySelectorAll(q)];
  const flow = {
    x: 0.5,
    y: 0.5,
    text: 1,
    morph: 0,
    mist: 0,
    scale: 1,
    night: 0,
    skip: false,
    rev: 0,
  };
  const clamp = (v) => Math.min(1, Math.max(0, v)),
    mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const reduced = matchMedia("(prefers-reduced-motion:reduce)"),
    narrow = matchMedia("(max-width:760px)"),
    list = matchMedia(
      "(max-width:760px),(max-width:1024px) and (orientation:portrait),(max-height:550px),(prefers-reduced-motion:reduce)",
    );
  const skills = $(".skills"),
    bar = $(".about-title"),
    contact = $("#contact"),
    proj = $("#projects"),
    hero = $("#hero");
  let width,
    height,
    sectionStart,
    projectIndex = -1,
    requested = false,
    notes = [];
  // 띄어쓰기를 유지하면서 글자 단위로 분리
  const segmenter =
    typeof Intl.Segmenter === "function"
      ? new Intl.Segmenter("ko", { granularity: "grapheme" })
      : null;
  for (const line of all(".about-desc p, .about-desc h3")) {
    const text = line.textContent;
    const chars = segmenter
      ? Array.from(segmenter.segment(text), (g) => g.segment)
      : Array.from(text);
    const fragment = document.createDocumentFragment();
    for (const ch of chars) {
      if (!ch.trim()) {
        fragment.append(ch);
        continue;
      }
      const span = document.createElement("span");
      span.textContent = ch;
      fragment.append(span);
      notes.push(span);
    }
    line.replaceChildren(fragment);
  }
  // 스크롤에 맞춰 본문 노출
  let typed = 0,
    goal = 0,
    nextKey = 0,
    keyFrame = 0;
  function setTyped(count) {
    while (typed < count) notes[typed++].classList.add("ink");
    while (typed > count) notes[--typed].classList.remove("ink");
  }
  function typeStep(now) {
    keyFrame = 0;
    const gap = goal - typed;
    if (!gap) return;
    if (now >= nextKey) {
      const step = narrow.matches
        ? 1
        : Math.max(1, Math.ceil(Math.abs(gap) / 18));
      setTyped(typed + Math.sign(gap) * step);
      nextKey = now + (Math.abs(gap) > 7 ? 8 : 22);
    }
    if (goal !== typed) keyFrame = requestAnimationFrame(typeStep);
  }
  function revealCopy(progress, instant) {
    goal = Math.round(progress * notes.length);
    if (instant) {
      cancelAnimationFrame(keyFrame);
      keyFrame = nextKey = 0;
      setTyped(goal);
    } else if (goal !== typed && !keyFrame)
      keyFrame = requestAnimationFrame(typeStep);
  }
  const works = all(".project-item");
  function save() {
    history.replaceState(
      { ...history.state, y: scrollY, project: projectIndex },
      "",
    );
  }

  function openIndex(i, focus) {
    if (i < 0 || i >= works.length) return;
    scrollTo(0, sectionStart + (0.22 + i * 0.78) * height);
    render();
    if (focus) works[i].focus({ preventScroll: true });
  }
  works.forEach((work, i) => {
    listen(work, "click", save);
    listen(work, "keydown", (e) => {
      if (list.matches) return;
      const n =
        e.key === "Home"
          ? 0
          : e.key === "End"
            ? 5
            : e.key === "ArrowLeft"
              ? i - 1
              : e.key === "ArrowRight"
                ? i + 1
                : e.key === "Tab"
                  ? i + (e.shiftKey ? -1 : 1)
                  : null;
      if (n !== null && n >= 0 && n < 6) {
        e.preventDefault();
        openIndex(n, true);
      }
    });
    listen(work, "focus", () => {
      if (
        !list.matches &&
        (proj.getBoundingClientRect().top > 0 ||
          proj.getBoundingClientRect().bottom < height)
      )
        openIndex(i, false);
    });
  });
  const siteHead = $(".header"),
    toggle = $(".menu-btn"),
    navLinks = all("#mainNav a");
  function menu(open) {
    toggle.setAttribute("aria-expanded", String(open));
  }
  toggle.onclick = () => menu(toggle.getAttribute("aria-expanded") !== "true");
  listen(document, "keydown", (e) => {
    if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      menu(false);
      toggle.focus();
    }
  });
  for (const event of ["pointerdown", "focusin"])
    listen(document, event, (e) => {
      if (!siteHead.contains(e.target)) menu(false);
    });
  listen(narrow, "change", () => menu(false));
  function jump(hash, focus) {
    const target = [hero, $("#about"), proj, contact].find(
      (el) => "#" + el.id === hash,
    );
    if (!target) return;
    const top =
      target === hero
        ? 0
        : target === proj
          ? sectionStart
          : target === contact
            ? scrollY + contact.getBoundingClientRect().top
            : reduced.matches
              ? $(".lead").getBoundingClientRect().top + scrollY
              : height * 0.93;
    scrollTo({ top, behavior: "instant" });
    render();
    if (focus) target.focus({ preventScroll: true });
  }
  for (const link of all(".header a,#back"))
    link.onclick = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      e.preventDefault();
      menu(false);
      jump(link.hash, true);
      history.replaceState(
        { ...history.state, y: scrollY, project: projectIndex },
        "",
        link.hash,
      );
    };
  const copyBox = $(".about-desc"),
    intro = all("#intro b"),
    rule = $(".rule"),
    items = all("#hero .intro-info"),
    diagram = $("#skills2");
  // 물 오브젝트 스크롤 위치 보정
  let waterTarget,
    waterY,
    waterFrame = 0,
    waterTime = 0;
  function updateWater(state) {
    waterTarget = state;
    const { y, h, red, intoP } = state;
    const jump = waterY === undefined || Math.abs(y - waterY) > 0.52 * h;
    if (
      red ||
      jump ||
      intoP > 1.2 ||
      y === 0 ||
      (state.stacked && state.align === 1)
    ) {
      cancelAnimationFrame(waterFrame);
      waterFrame = 0;
      waterY = y;
      paintWater(state, 0);
    } else if (!waterFrame) {
      waterTime = performance.now() - 16;
      advanceWater(performance.now());
    }
  }
  function advanceWater(now) {
    const { y, h } = waterTarget;
    const dt = Math.max(0, now - waterTime);
    waterTime = now;
    const residual = (waterY - y) * Math.exp(-dt / 76);
    const offset =
      Math.abs(residual) < 0.22
        ? 0
        : Math.max(-0.16 * h, Math.min(0.16 * h, residual));
    waterY = y + offset;
    paintWater(waterTarget, offset / h);
    waterFrame = offset ? requestAnimationFrame(advanceWater) : 0;
  }
  function paintWater(
    {
      y,
      h,
      stacked,
      red,
      intoSkills,
      intoP,
      n,
      orbitWidth,
      unit,
      centerX,
      centerY,
      align,
    },
    offset,
  ) {
    const scroll = y / h + offset;
    const lead = smooth(0, 0.82, scroll),
      out = smooth(0, 0.34, scroll);
    intoSkills += offset;
    intoP += offset;
    // 본문에서 역량 영역으로 이동
    const anchorX = stacked ? 0.735 : 0.808,
      anchorY = stacked ? 0.197 : 0.39;

    const smallScale = stacked
      ? Math.min(0.5, (h * 0.32) / unit)
      : Math.min(0.5, (width * 0.348) / unit);
    const centerScale = (orbitWidth / unit) * 0.84;
    const travel = smooth(0.14, 0.94, intoSkills);
    const spread = smooth(0.025, 0.97, intoP);
    const surface = smooth(0.04, 0.85, n);
    const mist = spread * (1 - surface);
    const stage = red ? +(y >= h * 0.9) : lead;
    flow.text = red ? 1 - stage : 1 - out;
    flow.morph = stage;
    flow.x = mix(mix(0.5, anchorX, stage), 0.5, travel);
    // 스크롤 방향에 따른 궤적
    const lift = red ? 0 : (stacked ? 0.016 : 0.03) * 4 * stage * (1 - stage);
    const drift = red
      ? 0
      : (stacked ? 0.019 : 0.034) * 4 * travel * (1 - travel);
    flow.y =
      mix(mix(0.5, anchorY, stage) - lift, stacked ? 0.5 : 0.54, travel) +
      drift;
    flow.scale = mix(
      mix(1, smallScale, stage + 0.28 * stage * (1 - stage)),
      centerScale,
      travel,
    );
    flow.y = mix(mix(flow.y, 0.51, spread), 0.467, surface);
    flow.scale = mix(
      mix(flow.scale, stacked ? 1.58 : 1.27, spread * (0.73 + 0.27 * spread)),
      stacked ? 1.04 : 0.84,
      surface,
    );
    // 원이 보이는 동안에는 스크롤 관성에 따른 위치 차이를 없앤다.
    flow.x = mix(flow.x, centerX, align);
    flow.y = mix(flow.y, centerY, align);
    flow.scale = mix(flow.scale, centerScale, align);
    flow.mist = mist;
    const night = smooth(0.03, 0.91, n);
    flow.night = night;
    const blur = mist * Math.max(15, Math.min(38, unit * 0.03));
    hero.style.filter = blur > 0.1 ? "blur(" + blur + "px)" : "none";
    hero.style.opacity =
      mix(mix(1, 0.78, stage), 0.435, spread) * (1 - surface) + surface;
    // 타이틀 노출
    intro.forEach((line, i) => {
      const enter = scroll - i * 0.078;
      line.style.transform =
        "translateY(" +
        (red ? 0 : (1 - smooth(0.41, 0.752, enter)) * 112) +
        "%)";
      line.style.opacity = red ? 1 : smooth(0.47, 0.67, enter);
    });
    flow.rev++;
  }
  // 화면 회전 전 보고 있던 섹션과 프로젝트 위치
  let view;
  function render() {
    requested = false;
    const y = scrollY,
      h = height,
      small = narrow.matches,
      red = reduced.matches;
    const out = red ? smooth(0.85, 1, y / h) : smooth(0, 0.34, y / h);
    const stacked = small && !(innerHeight <= 550 && width > innerHeight);
    const copyRect = copyBox.getBoundingClientRect(),
      read = 1 - copyRect.top / h,
      track = $(".about-desc-wrap").getBoundingClientRect();
    const duration = stacked ? 1.04 : 0.76;
    const progress = red ? 1 : clamp((0.77 - track.top / h) / duration);
    const intoSkills = 1 - $(".skill-wrap").getBoundingClientRect().top / h;
    const intoP = 1 - proj.getBoundingClientRect().top / h;
    const n = 1 - contact.getBoundingClientRect().top / h;

    const introTops = intro.map(
      (line) => line.parentElement.getBoundingClientRect().top / h,
    );
    // 역량 문구 노출
    const reveal = smooth(0.67, 0.96, intoSkills);
    diagram.style.opacity = red ? 1 : reveal * (1 - smooth(0, 0.3, intoP));
    diagram.style.transform =
      red || stacked
        ? "none"
        : "translateY(" +
          -0.92 *
            h *
            Math.max(0, 1 - intoSkills) *
            smooth(0.45, 0.67, intoSkills) +
          "px)";
    skills.classList.toggle("shown", intoSkills > 0.65 || red);
    // 주소창 높이와 다이어그램 이동을 반영해 캔버스 좌표로 변환
    const ring = diagram.getBoundingClientRect();
    const canvas = hero.getBoundingClientRect();
    updateWater({
      y,
      h,
      stacked,
      red,
      intoSkills,
      intoP,
      n,
      orbitWidth: ring.width,
      unit: Math.min(canvas.width, canvas.height),
      centerX: (ring.left + ring.width / 2 - canvas.left) / canvas.width,
      centerY: (ring.top + ring.height / 2 - canvas.top) / canvas.height,
      align: red
        ? smooth(0.45, 1, intoSkills) * (1 - smooth(0, 0.55, intoP))
        : smooth(0.46, 0.67, intoSkills) * (1 - smooth(0.3, 0.65, intoP)),
    });
    const night = flow.night;
    const stage = +(y >= h * 0.9);
    flow.skip = false;
    for (const item of items) {
      item.style.opacity = 1 - out;
      item.inert = out > 0.98;
      item.style.pointerEvents = out > 0.98 ? "none" : "auto";
    }
    const copyFade =
      smooth(0.03, 0.16, read) *
      (stacked
        ? 1 - smooth(0.18, 0.52, intoSkills)
        : 1 - smooth(0.39, 0.66, intoSkills));
    copyBox.style.opacity = red ? 1 : copyFade;
    const barAlpha =
      (red ? stage : smooth(0.26, 0.52, y / h)) * (1 - smooth(0, 0.35, intoP));
    bar.style.opacity = barAlpha;
    bar.inert = barAlpha < 0.4;
    // 모바일 본문 전환
    intro.forEach((line, i) => {
      const top = introTops[i];
      line.parentElement.style.opacity = red
        ? 1
        : stacked
          ? smooth(0.235, 0.32, top)
          : smooth(0.06, 0.145, top);
    });
    rule.style.transform =
      "scaleX(" + (red ? 1 : smooth(0.63, 1.06, y / h)) + ")";
    revealCopy(progress, red || copyFade === 0);
    const raw = clamp(((y - sectionStart) / h - 0.22) / 3.9) * 5;
    const x = Math.floor(raw) + smooth(0.21, 0.79, raw % 1);
    let current = 0;
    works.forEach((a, i) => {
      if (list.matches) {
        a.style.cssText = "";
        a.inert = false;
        if (a.getBoundingClientRect().top < h * 0.48) current = i;
        return;
      }
      const delta = i - x,
        d = Math.min(1, Math.abs(delta));
      a.style.transform =
        "translate3d(" + delta * 105 + "vw,0,0) scale(" + (1 - 0.14 * d) + ")";
      a.style.opacity = 1 - 0.46 * d;
      a.style.visibility = d >= 1 ? "hidden" : "visible";
      current = Math.round(x);
      a.inert = current !== i;
    });
    if (projectIndex !== current) {
      $("#current").textContent = projects[current].num;
      projectIndex = current;
    }
    view = {
      width,
      index: current,
      section:
        n > 0.5 ? "contact" : y >= sectionStart - 1 ? "projects" : "about",
      progress: y / sectionStart,
      atStart: Math.abs(y - sectionStart) < 2,
    };
    $(".progress div").style.transform = "scaleX(" + (1 + x) / 6 + ")";
    siteHead.classList.toggle("night", night > 0.51);
    const active = n > 0.47 ? 2 : intoP > 0.55 ? 1 : y > h * 0.52 ? 0 : -1;
    navLinks.forEach((link, i) => {
      if (i === active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
    contact.style.color = night > 0.51 ? "#f6fbfc" : "#182229";
    proj.style.opacity = 1 - smooth(0.07, 0.48, n);
  }
  function queue() {
    if (!requested) {
      requested = true;
      scrollFrame = requestAnimationFrame(render);
    }
  }
  function measure() {
    // 모바일에서는 스크롤 보정 없이 원과 물을 같은 화면 좌표에 고정
    skills.classList.toggle(
      "is-fixed",
      narrow.matches &&
        !reduced.matches &&
        !(
          innerHeight <= 550 &&
          document.documentElement.clientWidth > innerHeight
        ),
    );
    const previousView = view;
    width = document.documentElement.clientWidth;
    height = $(".skills").offsetHeight || innerHeight;
    if (reduced.matches || innerHeight <= 550) height = innerHeight;
    sectionStart = proj.getBoundingClientRect().top + scrollY;
    if (previousView && previousView.width !== width) {
      menu(false);
      const { section, index, progress, atStart } = previousView;
      if (section === "contact") {
        scrollTo(0, contact.getBoundingClientRect().top + scrollY);
      } else if (section === "projects") {
        const card = works[index];
        const top = list.matches
          ? card.getBoundingClientRect().top +
            scrollY -
            siteHead.offsetHeight -
            12
          : sectionStart + (0.22 + index * 0.78) * height;
        scrollTo(0, atStart ? sectionStart : top);
      } else {
        scrollTo(0, progress * sectionStart);
      }
    }
    render();
  }
  listen(window, "scroll", queue, { passive: true });
  listen(window, "resize", measure);
  const observer = new ResizeObserver(queue);
  observer.observe(hero);
  observer.observe(diagram);
  signal.addEventListener("abort", () => observer.disconnect());
  listen(reduced, "change", measure);
  const previous = history.scrollRestoration;
  history.scrollRestoration = "manual";
  function restore() {
    const s = history.state;
    if (s?.y != null) {
      scrollTo(0, s.y);
    } else if (location.hash) {
      jump(location.hash, false);
    }
    render();
  }
  measure();
  restore();
  listen(window, "pageshow", restore);
  document.fonts.ready.then(() => {
    if (!signal.aborted) measure();
  });
  initWater(flow, signal, listen);
  return () => {
    controller.abort();
    cancelAnimationFrame(scrollFrame);
    cancelAnimationFrame(keyFrame);
    cancelAnimationFrame(waterFrame);
    history.scrollRestoration = previous;
    toggle.onclick = null;
    for (const link of all(".header a,#back")) link.onclick = null;
  };
}
