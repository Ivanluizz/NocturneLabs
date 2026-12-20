// Efeitos decorativos locais à interface; não acessam contas nem dados.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const patterns = {
    open: ['#...........#..#...........#', '##.........######.........##', '###.......########.......###', '####.....##########.....####', '######..############..######', '############################', '############################', '.###.##################.###.', '..#...###.########.###...#..', '.......#...######...#.......', '............####............', '.............##.............'],
    folded: ['....#.......#..#.......#....', '...###.....######.....###...', '..#####...########...#####..', '..######.##########.######..', '...######################...', '....###.############.###....', '.....#...##########...#.....', '..........########..........', '..........########..........', '...........######...........', '............####............', '.............##.............']
  };
  const batLayer = document.createElement('div');
  batLayer.className = 'nocturne-bats';
  batLayer.setAttribute('aria-hidden', 'true');
  const smokeLayer = document.createElement('div');
  smokeLayer.className = 'nocturne-smoke';
  smokeLayer.setAttribute('aria-hidden', 'true');
  document.body.prepend(batLayer, smokeLayer);
  function frame(rows, name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 56 24');
    svg.classList.add(name);
    rows.forEach((row, y) => Array.from(row).forEach((cell, x) => {
      if (cell !== '#') return;
      const pixel = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      for (const [key, value] of Object.entries({x:x*2, y:y*2, width:2, height:2})) pixel.setAttribute(key, value);
      pixel.setAttribute('fill', 'var(--theme-bat)');
      svg.appendChild(pixel);
    }));
    return svg;
  }
  const bats = Array.from({length: 5}, (_, i) => {
    const el = document.createElement('div');
    el.className = 'nocturne-bat';
    const open = frame(patterns.open, 'open'), folded = frame(patterns.folded, 'folded');
    el.append(open, folded); batLayer.appendChild(el);
    return {el, open, folded, x: null, speed: 12 + (i % 4) * 3.2, phase: i * 1.17};
  });
  let previous = 0, frameId = 0;
  function animate(now) {
    if (reduced.matches || document.hidden) { frameId = 0; previous = 0; return; }
    const delta = previous ? Math.min((now - previous) / 1000, .12) : 0;
    previous = now;
    const width = innerWidth, height = innerHeight, time = now / 1000;
    bats.forEach((bat, i) => {
      if (bat.x === null) bat.x = (width + 56) * i / 6 - 56;
      bat.x += bat.speed * delta;
      if (bat.x > width + 56) bat.x = -56;
      const base = Math.max(58, Math.min(82 + (height - 170) * ((i + .5) / 6), Math.max(58, height - 42)));
      bat.el.style.transform = `translate(${Math.round(bat.x)}px,${Math.round(base + Math.sin(time * .85 + bat.phase) * 7)}px)`;
      const open = (Math.floor((time + bat.phase) * 2.1) & 1) === 0;
      bat.open.style.visibility = open ? 'visible' : 'hidden';
      bat.folded.style.visibility = open ? 'hidden' : 'visible';
    });
    frameId = requestAnimationFrame(animate);
  }
  function resume() { if (!frameId && !reduced.matches && !document.hidden) frameId = requestAnimationFrame(animate); }
  document.addEventListener('visibilitychange', resume);
  reduced.addEventListener('change', resume);
  resume();
  let last = -45, active = 0;
  document.addEventListener('pointerdown', event => {
    const now = performance.now();
    if (reduced.matches || now - last < 45 || active >= 64) return;
    last = now;
    const seed = Math.floor(now), offset = seed % 29 / 29 * Math.PI;
    for (let i = 0; i < 10 && active < 64; i++) {
      const angle = offset + i * Math.PI * 2 / 10, speed = 16 + (i * 13 + seed) % 19;
      const size = i % 4 === 0 ? 4 : i % 3 === 0 ? 2 : 3, life = .44 + (i % 4) * .07;
      const pixel = document.createElement('i');
      pixel.style.left = `${event.clientX - size / 2}px`; pixel.style.top = `${event.clientY - size / 2}px`;
      pixel.style.setProperty('--size', `${size}px`);
      pixel.style.setProperty('--color', `var(--theme-smoke${(i + Math.floor(now / 45)) % 4 + 1})`);
      pixel.style.setProperty('--dx', `${Math.cos(angle) * speed * .55 * life}px`);
      pixel.style.setProperty('--dy', `${(-12 - Math.abs(Math.sin(angle)) * speed) * life + 11 * life * life}px`);
      pixel.style.setProperty('--life', `${life}s`);
      smokeLayer.appendChild(pixel); active++;
      pixel.addEventListener('animationend', () => { pixel.remove(); active--; }, {once:true});
    }
  });
  for (const id of ['app', 'loginPanel']) {
    const target = document.getElementById(id);
    new MutationObserver(() => {
      if (target.hidden || reduced.matches) return;
      target.classList.remove('nocturne-enter'); void target.offsetWidth; target.classList.add('nocturne-enter');
    }).observe(target, {attributes:true, attributeFilter:['hidden']});
  }
  for (const [id, eventName] of [['prev', 'click'], ['next', 'click'], ['month', 'change']]) {
    document.getElementById(id).addEventListener(eventName, () => {
      if (reduced.matches) return;
      for (const panel of document.querySelectorAll('.balance, .tablecard')) {
        panel.classList.remove('nocturne-month'); void panel.offsetWidth; panel.classList.add('nocturne-month');
      }
    });
  }
})();
