/* Painel Sanbox — tela de senha das páginas.
   A senha é conferida pelo Apps Script; aqui ela só fica guardada neste navegador até vencer.
   Uso: Acesso.iniciar({ pagina:'ml', nome:'Reclamações Mercado Livre', api:URL, entrou:carregar, limpar:fn, ocupado:fn }) */
const Acesso = (() => {
  let c = {}, tela = null;
  const local = () => 'sanbox_senha_' + c.pagina;

  function senha() {
    try {
      const s = JSON.parse(localStorage.getItem(local()) || 'null');
      if (s && s.k && Date.now() < s.ate) return s.k;
    } catch (e) {}
    esquecer();
    return '';
  }
  function esquecer() { localStorage.removeItem(local()); if (c.limpar) c.limpar(); }

  function montar() {
    const css = document.createElement('style');
    css.textContent = `
      .ac{position:fixed;inset:0;z-index:999;display:grid;place-items:center;padding:20px;background:#121317;font-family:Hind,"Segoe UI",Arial,sans-serif;color:#f6f6f7}
      .ac form{width:min(100%,380px);text-align:center}
      .ac img{width:190px;height:auto}
      .ac h2{margin:26px 0 4px;font-size:22px;line-height:1.25}
      .ac p{margin:0;color:#b4b7bf;font-size:16px;line-height:1.45}
      .ac label{display:block;margin:24px 0 6px;text-align:left;font-weight:600;font-size:15px}
      .ac input{width:100%;padding:13px 14px;border:1px solid #4a4e57;border-radius:6px;background:#1e2025;color:#fff;font:inherit;font-size:17px}
      .ac input:focus{outline:2px solid #ff7123;outline-offset:1px}
      .ac button{width:100%;margin-top:14px;padding:13px;border:0;border-radius:6px;background:#ff7123;color:#1a0b03;font:inherit;font-weight:700;font-size:17px;cursor:pointer}
      .ac button:hover{background:#ff8d4d}.ac button:disabled{opacity:.6;cursor:wait}
      .ac button:focus-visible,.ac a:focus-visible{outline:2px solid #fff;outline-offset:2px}
      .ac .ac-erro{min-height:1.45em;margin-top:10px;color:#ff9d9d}
      .ac a{display:inline-block;margin-top:14px;color:#b4b7bf}`;
    document.head.append(css);
    tela = document.createElement('div');
    tela.className = 'ac';
    tela.innerHTML = `<form><img src="assets/logo-sanbox.svg" alt="Sanbox"><h2></h2><p>Digite a senha desta página.</p>
      <label for="acSenha">Senha</label><input id="acSenha" type="password" autocomplete="current-password" required>
      <button>Entrar</button><p class="ac-erro" role="alert"></p><a href="index.html">Voltar ao início</a></form>`;
    tela.querySelector('h2').textContent = c.nome;
    tela.querySelector('form').addEventListener('submit', entrar);
  }

  function pedir(msg) {
    if (!tela) montar();
    if (!tela.isConnected) document.body.append(tela);
    tela.querySelector('.ac-erro').textContent = msg || '';
    const i = tela.querySelector('input'); i.value = ''; i.focus();
  }

  async function entrar(ev) {
    ev.preventDefault();
    const i = tela.querySelector('input'), b = tela.querySelector('button'), aviso = tela.querySelector('.ac-erro');
    b.disabled = true; b.textContent = 'Conferindo...'; aviso.textContent = '';
    try {
      const r = await fetch(c.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'entrar', pagina: c.pagina, key: i.value }) });
      const j = await r.json();
      if (!j.ok) { aviso.textContent = /inv[aá]lida/i.test(j.error) ? 'Senha incorreta.' : j.error; i.select(); return; }
      localStorage.setItem(local(), JSON.stringify({ k: i.value, ate: Date.now() + j.horas * 3600000 }));
      tela.remove();
      c.entrou();
    } catch (e) { aviso.textContent = 'Sem conexão com a planilha. Tente de novo.'; }
    finally { b.disabled = false; b.textContent = 'Entrar'; }
  }

  function iniciar(cfg) {
    c = cfg;
    localStorage.removeItem('sanbox_api_key'); // chave do sistema antigo
    // página deixada aberta: quando a senha vence, sai dos dados e pede de novo
    setInterval(() => { if (!(tela && tela.isConnected) && !(c.ocupado && c.ocupado()) && !senha()) location.reload(); }, 60000);
  }
  /* true = a resposta da API recusou a senha (já mostra a tela) */
  function recusou(j) {
    if (!j || j.ok || j.codigo !== 'senha') return false;
    esquecer(); pedir('A senha mudou ou venceu. Digite de novo.');
    return true;
  }
  return { iniciar, senha, pedir, recusou, sair() { esquecer(); location.reload(); } };
})();
