// Matrizes dos ícones de ação do NocturneMacro, adaptadas para SVG.
const sprites = {
  cross: ['................','..##........##..','..###......###..','...###....###...','....###..###....','.....######.....','......####......','......####......','.....######.....','....###..###....','...###....###...','..###......###..','..##........##..','................'],
  pen: ['............##..','...........####.','..........####..','..#......####...','.###....####....','..#....####.....','......####......','.....####.......','....####........','...####.........','..####..........','..###...........','..##............','.##.............'],
  batOpen: ['................','................','.#....#..#....#.','.##...####...##.','.###.######.###.','.##############.','.#####O##O#####.','.##############.','..###.####.###..','...##..##..##...','.......##.......','................','................','................'],
  batFolded: ['................','................','......#..#......','......####......','..#..######..#..','.###.######.###.','.#####O##O#####.','..############..','...##########...','....##.##.##....','.......##.......','................','................','................'],
  snakeA: ['................','..........###...','.........##O##..','.........#####..','...........##...','......#######...','.....##.........','.....##.........','......######....','...........##...','..##.......##...','..##########....','...########.....','................'],
  snakeB: ['................','.........###....','........##O##...','........#####...','..........##....','......#####.....','.....##.........','.....###........','.......#####....','...........##...','..##.......##...','..##########....','...########.....','................']
};
const ns = 'http://www.w3.org/2000/svg';
export function createActionGlyph(kind) {
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.classList.add('action-glyph');
  const frames = kind === 'delete' ? [sprites.cross, sprites.batOpen, sprites.batFolded] : [sprites.pen, sprites.snakeA, sprites.snakeB];
  const animated = document.createElementNS(ns, 'g');
  animated.classList.add('glyph-animated');
  frames.forEach((rows, i) => {
    const group = document.createElementNS(ns, 'g');
    group.classList.add(['glyph-base', 'glyph-frame-a', 'glyph-frame-b'][i]);
    rows.forEach((row, y) => [...row].forEach((pixel, x) => {
      if (pixel !== '#' && pixel !== 'O') return;
      const rect = document.createElementNS(ns, 'rect');
      for (const [key, value] of Object.entries({x, y:y+1, width:1, height:1})) rect.setAttribute(key, value);
      rect.setAttribute('fill', pixel === 'O' ? 'var(--theme-panel)' : 'currentColor');
      group.appendChild(rect);
    }));
    if (i === 0) svg.appendChild(group); else animated.appendChild(group);
  });
  svg.appendChild(animated);
  return svg;
}
