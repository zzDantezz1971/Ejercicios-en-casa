/* Página de administración de los códigos (en castellano, para el autor de la app). */
export const ADMIN_HTML = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Códigos de Kasa Fit</title>
<style>
  :root { --bg: #0b0f19; --card: #151b2b; --line: #26304a; --text: #eef2ff; --muted: #9aa6c4; --gold: #f2c14e; --red: #ef5b5b; --blue: #4a7bff; }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--text); font: 16px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  main { max-width: 640px; margin: 0 auto; padding: 20px 16px 48px; }
  h1 { font-size: 24px; margin: 0 0 4px; }
  .muted { color: var(--muted); font-size: 14px; }
  form, .card { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 14px; margin-top: 14px; }
  input { width: 100%; padding: 12px; border-radius: 10px; border: 1px solid var(--line); background: #0f1524; color: var(--text); font-size: 16px; }
  button { font: inherit; border: 0; border-radius: 10px; padding: 9px 14px; cursor: pointer; background: var(--blue); color: #fff; }
  button.ghost { background: transparent; border: 1px solid var(--line); color: var(--text); }
  button.danger { background: transparent; border: 1px solid var(--red); color: var(--red); }
  .row { display: flex; gap: 8px; align-items: center; justify-content: space-between; flex-wrap: wrap; }
  .name { font-weight: 700; font-size: 18px; letter-spacing: .5px; }
  .tag { font-size: 13px; padding: 2px 8px; border-radius: 99px; border: 1px solid var(--line); color: var(--muted); }
  .tag.full { border-color: var(--gold); color: var(--gold); }
  .tag.off { border-color: var(--red); color: var(--red); }
  .dev { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 8px 0; border-top: 1px solid var(--line); font-size: 14px; }
  .dev code { color: var(--muted); }
  #msg { min-height: 1.4em; margin-top: 10px; }
</style>
</head>
<body>
<main>
  <h1>Códigos de Kasa Fit</h1>
  <p class="muted">Cada código vale en <b id="max">2</b> móviles. «Liberar» deja sitio para otro móvil; «Anular» hace que el código deje de valer en todos.</p>
  <form id="login">
    <label class="muted" for="pw">Contraseña de administración</label>
    <div class="row" style="margin-top:6px"><input id="pw" type="password" autocomplete="current-password" style="flex:1"><button>Entrar</button></div>
  </form>
  <div id="msg" class="muted" aria-live="polite"></div>
  <div id="list"></div>
</main>
<script>
const $ = (id) => document.getElementById(id);
let pw = '';
try { pw = sessionStorage.getItem('pw') || ''; } catch (e) {}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const when = (iso) => new Date(iso).toLocaleString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

async function api(path, body) {
  const r = await fetch(path, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + pw, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 401) { $('login').hidden = false; throw new Error('Contraseña incorrecta.'); }
  if (!r.ok) throw new Error('Error del servidor (' + r.status + ').');
  return r.json();
}

async function load() {
  $('msg').textContent = 'Cargando…';
  try {
    const { codes, max } = await api('/admin/api/codes');
    $('login').hidden = true;
    try { sessionStorage.setItem('pw', pw); } catch (e) {}
    $('max').textContent = max;
    $('msg').textContent = codes.length ? codes.length + (codes.length === 1 ? ' código usado.' : ' códigos usados.') : 'Todavía no se ha activado ningún código.';
    $('list').innerHTML = codes.map((c) => {
      const tag = c.revoked ? '<span class="tag off">Anulado</span>' : '<span class="tag' + (c.devices.length >= max ? ' full' : '') + '">' + c.devices.length + ' de ' + max + ' móviles</span>';
      const devs = c.devices.map((d, i) => '<div class="dev"><span>Móvil ' + (i + 1) + ' · ' + esc(when(d.at)) + '<br><code>' + esc(d.d.slice(0, 8)) + '…</code></span>' +
        '<button class="ghost" data-free="' + esc(c.name) + '" data-dev="' + esc(d.d) + '">Liberar</button></div>').join('');
      return '<div class="card"><div class="row"><span class="name">' + esc(c.name) + '</span>' + tag + '</div>' + devs +
        '<div class="row" style="margin-top:10px;justify-content:flex-end"><button class="' + (c.revoked ? 'ghost' : 'danger') + '" data-revoke="' + esc(c.name) + '" data-on="' + (!c.revoked) + '">' + (c.revoked ? 'Volver a activar' : 'Anular') + '</button></div></div>';
    }).join('');
  } catch (e) { $('msg').textContent = e.message; }
}

$('login').addEventListener('submit', (e) => { e.preventDefault(); pw = $('pw').value; load(); });
$('list').addEventListener('click', async (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  try {
    if (b.dataset.free) {
      if (!confirm('¿Liberar este móvil del código ' + b.dataset.free + '? En ese móvil dejará de tener Prémium.')) return;
      await api('/admin/api/free', { name: b.dataset.free, device: b.dataset.dev });
    } else if (b.dataset.revoke) {
      const on = b.dataset.on === 'true';
      if (!confirm(on ? '¿Anular el código ' + b.dataset.revoke + '? Dejará de valer en todos los móviles.' : '¿Volver a activar el código ' + b.dataset.revoke + '?')) return;
      await api('/admin/api/revoke', { name: b.dataset.revoke, revoked: on });
    }
    load();
  } catch (err) { $('msg').textContent = err.message; }
});
if (pw) load(); else $('pw').focus();
</script>
</body>
</html>`;
