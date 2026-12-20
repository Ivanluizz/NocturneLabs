// Somente distribuições têm o meta de versão; localhost continua com Live Reload.
(() => {
  const version = document.querySelector('meta[name="nocturne-build"]')?.content;
  if (!version) return;
  const diagnostic = document.createElement('span');
  diagnostic.className = 'build-version'; diagnostic.textContent = `Versão ${version}`;
  diagnostic.title = 'Identificador da distribuição carregada';
  document.querySelector('.foot')?.append(diagnostic);
  let notice = null, checking = false;
  async function check() {
    if (checking || notice || document.hidden) return;
    checking = true;
    try {
      const response = await fetch('/version.json', {cache:'no-store'});
      if (!response.ok) return;
      const next = await response.json();
      if (!/^[0-9a-f]{16}$/.test(next.version) || next.version === version) return;
      notice = document.createElement('aside'); notice.className = 'update-notice';
      notice.setAttribute('role','status');
      const text = document.createElement('span'); text.textContent = 'Nova versão disponível. Ao atualizar, dados não salvos do formulário serão perdidos.';
      const button = document.createElement('button'); button.type='button'; button.textContent='Atualizar agora';
      button.addEventListener('click', () => location.reload());
      notice.append(text,button); document.body.appendChild(notice);
    } catch {} finally { checking = false; }
  }
  window.addEventListener('focus',check);
  document.addEventListener('visibilitychange',check);
  setInterval(check,60000);
  check();
})();
