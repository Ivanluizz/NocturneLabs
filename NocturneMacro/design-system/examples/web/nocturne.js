(() => {
  const root = document.documentElement;
  const app = document.getElementById("app");
  const field = document.getElementById("bat-field");
  const smokeLayer = document.getElementById("smoke-layer");
  const themeButton = document.getElementById("theme-button");
  const panel = document.getElementById("panel");
  const tabs = Array.from(document.querySelectorAll(".tab"));
  const patterns = {
    open: ["#...........#..#...........#", "##.........######.........##", "###.......########.......###", "####.....##########.....####", "######..############..######", "############################", "############################", ".###.##################.###.", "..#...###.########.###...#..", ".......#...######...#.......", "............####............", ".............##............."],
    folded: ["....#.......#..#.......#....", "...###.....######.....###...", "..#####...########...#####..", "..######.##########.######..", "...######################...", "....###.############.###....", ".....#...##########...#.....", "..........########..........", "..........########..........", "...........######...........", "............####............", ".............##............."]
  };

  function frame(rows, className) {
    let rects = "";
    rows.forEach((row, y) => Array.from(row).forEach((cell, x) => {
      if (cell === "#") rects += '<rect x="' + (x * 2) + '" y="' + (y * 2) + '" width="2" height="2" fill="var(--theme-bat)"/>';
    }));
    return '<svg class="' + className + '" viewBox="0 0 56 24" aria-hidden="true">' + rects + "</svg>";
  }

  const bats = [];
  for (let i = 0; i < 5; i++) {
    const sprite = document.createElement("div");
    sprite.className = "bat-sprite";
    sprite.innerHTML = frame(patterns.open, "open") + frame(patterns.folded, "folded");
    field.appendChild(sprite);
    bats.push({ element: sprite, x: 0, y: 0, baseY: 0, speed: 12 + (i % 4) * 3.2, phase: i * 1.17, width: 56 });
  }

  let previous = 0;
  function animateBats(nowMs) {
    const now = nowMs / 1000;
    const firstFrame = previous === 0;
    const delta = firstFrame ? 0 : Math.min((nowMs - previous) / 1000, 0.12);
    previous = nowMs;
    const width = field.clientWidth;
    const height = field.clientHeight;
    bats.forEach((bat, i) => {
      if (firstFrame) {
        bat.x = (width + bat.width) * i / 6 - bat.width;
        bat.baseY = Math.max(58, Math.min(82 + (height - 170) * ((i + 0.5) / 6), Math.max(58, height - 42)));
      }
      bat.x += bat.speed * delta;
      if (bat.x > width + bat.width) bat.x = -bat.width;
      bat.y = bat.baseY + Math.sin(now * 0.85 + bat.phase) * 7;
      bat.element.style.transform = "translate(" + bat.x + "px," + bat.y + "px)";
      const open = (Math.floor((now + bat.phase) * 2.1) & 1) === 0;
      bat.element.querySelector(".open").style.visibility = open ? "visible" : "hidden";
      bat.element.querySelector(".folded").style.visibility = open ? "hidden" : "visible";
    });
    requestAnimationFrame(animateBats);
  }
  requestAnimationFrame(animateBats);

  themeButton.addEventListener("click", () => {
    const light = root.dataset.theme !== "light";
    root.dataset.theme = light ? "light" : "dark";
    const label = light ? "Alternar para o tema escuro" : "Alternar para o tema claro";
    themeButton.setAttribute("aria-label", label);
    themeButton.title = label;
  });

  let selectedIndex = 0;
  let tabTimer = 0;
  tabs.forEach((tab, index) => tab.addEventListener("click", () => {
    if (index === selectedIndex || tabTimer) return;
    const direction = index > selectedIndex ? 1 : -1;
    selectedIndex = index;
    tabs.forEach((item, i) => item.setAttribute("aria-selected", String(i === index)));
    panel.style.setProperty("--tab-offset", (direction * 26) + "px");
    panel.classList.remove("enter");
    panel.classList.remove("entering");
    panel.classList.add("leaving");
    tabTimer = window.setTimeout(() => {
      panel.querySelector(".heading").textContent = tab.dataset.title;
      panel.classList.remove("leaving");
      panel.style.transition = "none";
      panel.style.transform = "translateX(" + (-direction * 26) + "px)";
      panel.style.opacity = "0";
      void panel.offsetWidth;
      panel.style.removeProperty("transition");
      panel.classList.add("entering");
      requestAnimationFrame(() => {
        panel.style.removeProperty("transform");
        panel.style.removeProperty("opacity");
      });
      tabTimer = window.setTimeout(() => {
        panel.classList.remove("entering");
        tabTimer = 0;
      }, 230);
    }, 230);
  }));

  let lastSmoke = -45;
  let activeSmoke = 0;
  app.addEventListener("pointerdown", event => {
    const now = performance.now();
    if (now - lastSmoke < 45 || activeSmoke >= 64) return;
    lastSmoke = now;
    const rect = app.getBoundingClientRect();
    const originX = event.clientX - rect.left;
    const originY = event.clientY - rect.top;
    const offset = Math.floor(now) % 29 / 29 * Math.PI;
    for (let i = 0; i < 10 && activeSmoke < 64; i++) {
      const angle = offset + i * Math.PI * 2 / 10;
      const speed = 16 + ((i * 13 + Math.floor(now)) % 19);
      const size = i % 4 === 0 ? 4 : (i % 3 === 0 ? 2 : 3);
      const life = .44 + (i % 4) * .07;
      const pixel = document.createElement("i");
      pixel.className = "smoke-pixel";
      pixel.style.left = (originX + Math.cos(angle) * 2 - size / 2) + "px";
      pixel.style.top = (originY + Math.sin(angle) * 2 - size / 2) + "px";
      pixel.style.setProperty("--pixel-size", size + "px");
      pixel.style.setProperty("--smoke-color", "var(--theme-smoke" + ((i + Math.floor(now / 45)) % 4 + 1) + ")");
      pixel.style.setProperty("--end-x", (Math.cos(angle) * speed * .55 * life) + "px");
      pixel.style.setProperty("--end-y", (-12 - Math.abs(Math.sin(angle)) * speed) * life + 11 * life * life + "px");
      pixel.style.setProperty("--life", life + "s");
      smokeLayer.appendChild(pixel);
      activeSmoke++;
      pixel.addEventListener("animationend", () => { pixel.remove(); activeSmoke--; }, { once: true });
    }
  });
})();

