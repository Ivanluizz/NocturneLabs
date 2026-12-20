// Diálogo acessível inspirado em ThemedDialogWindow do NocturneMacro.
let dialogOpen = false;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export async function confirmDialog({ title, message, confirmText = 'Continuar', danger = false }) {
  if (dialogOpen) return false;
  dialogOpen = true;
  const previousFocus = document.activeElement;
  const dialog = document.createElement('dialog');
  dialog.className = 'nocturne-dialog';
  dialog.setAttribute('aria-labelledby', 'nocturne-dialog-title');
  dialog.setAttribute('aria-describedby', 'nocturne-dialog-message');

  const header = document.createElement('header');
  header.className = 'nocturne-dialog-header';
  const heading = document.createElement('h2');
  heading.id = 'nocturne-dialog-title';
  heading.textContent = '✦  ' + title.toLocaleUpperCase('pt-BR');
  const close = document.createElement('button');
  close.type = 'button'; close.className = 'nocturne-dialog-close'; close.textContent = '×';
  close.setAttribute('aria-label', 'Fechar');
  header.append(heading, close);
  const content = document.createElement('div'); content.className = 'nocturne-dialog-content';
  const description = document.createElement('p'); description.id = 'nocturne-dialog-message'; description.textContent = message;
  const actions = document.createElement('div'); actions.className = 'nocturne-dialog-actions';
  const cancel = document.createElement('button'); cancel.type = 'button'; cancel.textContent = 'Cancelar';
  const confirm = document.createElement('button'); confirm.type = 'button'; confirm.textContent = confirmText;
  confirm.className = danger ? 'nocturne-dialog-danger' : 'primary';
  actions.append(cancel, confirm); content.append(description, actions);
  const smoke = document.createElement('div'); smoke.className = 'nocturne-dialog-smoke'; smoke.setAttribute('aria-hidden', 'true');
  dialog.append(header, content, smoke); document.body.appendChild(dialog);

  let closing = false, animationVersion = 0, opening = false;
  function tiles(appearing) {
    smoke.replaceChildren();
    const width = dialog.clientWidth, height = dialog.clientHeight;
    const size = Math.max(10, Math.ceil(Math.max(width / 48, height / 28)));
    const fragment = document.createDocumentFragment();
    for (let y = 0; y < Math.ceil(height / size); y++) for (let x = 0; x < Math.ceil(width / size); x++) {
      const tile = document.createElement('i');
      tile.style.left = `${x * size}px`; tile.style.top = `${y * size}px`;
      tile.style.width = `${size + 1}px`; tile.style.height = `${size + 1}px`;
      tile.style.background = `var(--theme-smoke${1 + (x * 3 + y * 7) % 4})`;
      tile.style.animationDelay = `${(appearing ? 110 : 0) + (x * 23 + y * 41) % 170}ms`;
      tile.className = appearing ? 'smoke-reveal' : 'smoke-cover';
      fragment.appendChild(tile);
    }
    smoke.replaceChildren(fragment);
  }
  try {
    dialog.showModal();
    cancel.focus();
    if (!reducedMotion()) {
      opening = true;
      const version = ++animationVersion;
      tiles(true);
      setTimeout(() => {
        if (version === animationVersion && !closing) { smoke.replaceChildren(); smoke.classList.add('is-clear'); opening = false; }
      }, 650);
    } else smoke.classList.add('is-clear');

    return await new Promise(resolve => {
      async function finish(result) {
        if (closing) return;
        closing = true; opening = false; ++animationVersion;
        if (!reducedMotion()) {
          smoke.classList.remove('is-clear'); tiles(false);
          await wait(420); dialog.classList.add('is-closing'); await wait(250);
        }
        dialog.close(); dialog.remove();
        if (previousFocus?.isConnected) previousFocus.focus();
        resolve(result);
      }
      cancel.addEventListener('click', () => finish(false));
      close.addEventListener('click', () => finish(false));
      confirm.addEventListener('click', () => finish(true));
      dialog.addEventListener('cancel', event => { event.preventDefault(); finish(false); });
      dialog.addEventListener('keydown', event => { if ((opening || closing) && ['Enter', ' '].includes(event.key)) event.preventDefault(); }, true);
    });
  } finally {
    dialog.remove(); dialogOpen = false;
  }
}
