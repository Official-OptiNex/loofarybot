// Cat Gunner dashboard tab: credentials, layout, per-board appearance, live preview, enable/disable.
(function () {
  const { guildId } = window.CG;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let state = JSON.parse($('cgData').textContent);
  let lang = 'en';
  const LANGS = Object.keys(state.langLabels);
  // Display order in the channel = Main Stage at the bottom, so preview top→bottom is the reverse of postOrder.
  const DISPLAY = [...state.postOrder].reverse(); // [stage, boss, hunt, raid]

  function toast(msg) { const t = $('toast'); t.textContent = msg; t.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => (t.style.display = 'none'), 3200); }
  async function api(method, path, body) {
    const r = await fetch(`/dashboard/${guildId}/catgunner${path}`, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || `Request failed (${r.status}).`);
    if (d.config) state = { ...state, ...d.config };
    return d;
  }

  const realLines = {}; // lang -> { mode: { lines:[md], total, version } } once fetched

  // Sample rows mirror the bot's formatRow (badge · **name** · **score** · 🏁 `stage`).
  const sample = (mode) => Array.from({ length: 10 }, (_, i) => {
    const score = 158000 - i * 1234;
    const badge = i < 3 ? ['🥇', '🥈', '🥉'][i] : '`#' + String(i + 1).padStart(2, '0') + '`';
    const name = ['NyanBlaster', 'Mittens', 'そら', '김고양이', 'PounceKing', 'Whiskers', 'catto', '네코', 'みけ', 'Tuna'][i];
    const stage = mode === 'stage' ? `  ·  🏁 \`${Math.floor(score / 10) + 1}-${(score % 10) + 1}\`` : '';
    return `${badge}  **${name}**  ·  **${score.toLocaleString()}**${stage}`;
  });

  // Render one Discord-markdown line to safe HTML (escape, then **bold** and `code`).
  const mdLine = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>');

  function previewEmbed(mode) {
    const b = state.boards[mode];
    const title = `${b.emoji || ''} ${b.title || mode} — ${state.langLabels[lang]}`.trim();
    const real = realLines[lang] && realLines[lang][mode];
    const lines = (real ? real.lines : sample(mode)).map(mdLine).join('<br>');
    const total = real ? real.total : 100;
    const version = real && real.version != null ? ` · v${real.version}` : '';
    return `<div class="cg-embed" style="border-left-color:${esc(b.color)}">
      <div class="t">${esc(title)}</div>
      <div class="rows">${lines}</div>
      <div class="meta">🔄 Updating in 2 hours · Ranks 1-10 of ${total}${version}</div>
      <div class="pager"><span>«</span><span>‹</span><span class="cur">1-10</span><span>›</span><span>»</span></div>
    </div>`;
  }

  function renderPreview() {
    const kind = realLines[lang] ? 'live data' : 'sample data';
    $('cgPreview').innerHTML = DISPLAY.map(previewEmbed).join('') + `<p style="color:#949ba4; font-size:0.74rem; margin:0.3rem 0 0;">↑ Main Stage ends up at the bottom of #${esc(state.channels[lang].name)} · showing ${kind}</p>`;
  }

  window.fetchPreview = async () => {
    const btn = $('cgFetch'); btn.disabled = true; const was = btn.textContent; btn.textContent = '⏳ Fetching…';
    try {
      const d = await api('POST', '/preview', { lang });
      realLines[lang] = d.boards;
      $('cgPreviewNote').textContent = `Showing the real top 10 for ${state.langLabels[lang]}.`;
      renderPreview();
    } catch (e) { toast(`❌ ${e.message}`); }
    finally { btn.disabled = false; btn.textContent = was; }
  };

  function renderBoards() {
    $('cgBoards').innerHTML = DISPLAY.map((mode) => {
      const b = state.boards[mode];
      return `<div class="cg-board" data-mode="${mode}">
        <span class="lab">${esc(state.modeLabels[mode])}</span>
        <input type="text" class="b-title" value="${esc(b.title)}" maxlength="80" placeholder="Title" aria-label="${esc(state.modeLabels[mode])} title">
        <input type="text" class="emoji b-emoji" value="${esc(b.emoji)}" maxlength="32" placeholder="🎯" aria-label="${esc(state.modeLabels[mode])} emoji">
        <input type="color" class="b-color" value="${/^#[0-9a-f]{6}$/i.test(b.color) ? b.color : '#5865f2'}" aria-label="${esc(state.modeLabels[mode])} color">
      </div>`;
    }).join('');
    $('cgBoards').querySelectorAll('.cg-board').forEach((row) => {
      const mode = row.dataset.mode;
      const read = () => { const b = state.boards[mode]; b.title = row.querySelector('.b-title').value; b.emoji = row.querySelector('.b-emoji').value; b.color = row.querySelector('.b-color').value; renderPreview(); };
      row.querySelectorAll('input').forEach((el) => el.addEventListener('input', read));
    });
  }

  function renderLangs() {
    $('cgLangs').innerHTML = LANGS.map((l) => `<button type="button" data-l="${l}" class="${l === lang ? 'on' : ''}">${esc(state.langLabels[l])}</button>`).join('');
    $('cgLangs').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
      lang = b.dataset.l;
      $('cgChannel').value = state.channels[lang].name;
      $('cgPreviewNote').textContent = realLines[lang] ? `Showing the real top 10 for ${state.langLabels[lang]}.` : 'Showing sample data — press Fetch to pull the real top 10.';
      renderLangs();
      renderPreview();
    }));
  }

  function renderStatus() {
    $('cgStatus').innerHTML = `<span class="status-chip ${state.enabled ? 'good' : ''}"><span class="dot"></span>${state.enabled ? 'On' : 'Off'}</span>`;
    $('cgCredState').textContent = state.hasCredentials ? '✅ A login is saved.' : '❌ No login saved yet.';
    // Both buttons stay visible; the one that doesn't apply is greyed out, so you can always disable.
    $('cgEnableBtn').disabled = state.enabled;
    $('cgDisableBtn').disabled = !state.enabled;
    $('cgRefresh').disabled = !state.enabled;
  }

  $('cgChannel').addEventListener('input', () => { state.channels[lang].name = $('cgChannel').value; renderPreview(); });

  window.saveCreds = async () => {
    const email = $('cgEmail').value.trim(); const password = $('cgPassword').value;
    if (!email || !password) return toast('❌ Enter both an email and a password.');
    try { await api('POST', '/credentials', { email, password }); $('cgPassword').value = ''; renderStatus(); toast('🔐 PlayFab login saved.'); }
    catch (e) { toast(`❌ ${e.message}`); }
  };
  window.saveLayout = async () => {
    try {
      await api('POST', '/config', { categoryName: $('cgCategory').value, channels: state.channels, boards: state.boards });
      renderLangs(); renderBoards(); renderPreview(); toast('💾 Saved.');
    } catch (e) { toast(`❌ ${e.message}`); }
  };
  window.toggleEnable = async (on) => {
    const btn = on ? $('cgEnableBtn') : $('cgDisableBtn');
    if (!on && !confirm('Stop the Cat Gunner updates? The category and channels are kept — nothing is deleted.')) return;
    btn.disabled = true;
    try {
      if (on) { await api('POST', '/config', { categoryName: $('cgCategory').value, channels: state.channels, boards: state.boards }); await api('POST', '/enable'); toast('✅ Enabled — building channels & first refresh…'); }
      else { await api('POST', '/disable', { deleteChannels: false }); toast('🛑 Disabled — channels kept.'); }
    } catch (e) { toast(`❌ ${e.message}`); } finally { renderStatus(); } // renderStatus sets the correct enabled/disabled button states
  };
  window.refreshNow = async () => { try { await api('POST', '/refresh'); toast('🔄 Refreshing all boards now — give it a minute.'); } catch (e) { toast(`❌ ${e.message}`); } };
  window.deleteChannels = async () => {
    if (!confirm('Delete the Cat Gunner category and ALL its channels? This can’t be undone.')) return;
    const btn = $('cgDelete'); btn.disabled = true;
    try { await api('POST', '/disable', { deleteChannels: true }); toast('🗑️ Removed the Cat Gunner category and channels.'); }
    catch (e) { toast(`❌ ${e.message}`); }
    finally { btn.disabled = false; renderStatus(); }
  };

  // init
  $('cgEmail').value = state.email || '';
  $('cgCategory').value = state.categoryName || '';
  $('cgChannel').value = state.channels[lang].name;
  renderLangs(); renderBoards(); renderPreview(); renderStatus();
})();
