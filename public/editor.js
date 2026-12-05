// ============================================================ //
//  FORJA & MENTE — editor.js                                    //
//  Edición de ejercicios / días / frases + sync con Google Drive //
// ============================================================ //

// 1) PEGA AQUÍ tu OAuth Client ID de Google Cloud (tipo "Web application")
const GOOGLE_CLIENT_ID = '971301964521-87cood5ag26dviarf73u3p38934d2oic.apps.googleusercontent.com';

const DRIVE_FILE = 'iron-mind-data.json', LINK_KEY = 'iron_drive_linked';
const BTN = 'text-xs text-gray-400 hover:text-white transition flex items-center gap-1.5 bg-gray-800/60 px-2.5 py-1 rounded-md border border-gray-700 active:scale-95';
const INPUT = 'mt-1 w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-100 focus:outline-none focus:border-blue-500';
const $ = id => document.getElementById(id);

// ---------- Persistencia local ----------
function saveLocal() {
    try { localStorage.setItem(DATA_KEY, JSON.stringify({ routines, quotes, updatedAt: dataUpdatedAt })); } catch (e) { /* noop */ }
}
function persistAll() { dataUpdatedAt = Date.now(); saveLocal(); queueSync(); }

const _save = saveUserState;  saveUserState = function () { _save(); persistAll(); };
const _reset = resetRoutine;  resetRoutine = function () { _reset(); persistAll(); };

// Todo lo que se guarda en Drive (rutinas, frases, casillas y celebraciones)
function snap() {
    const g = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
    const state = {}, celebrated = {};
    ['him', 'her'].forEach(u => {
        state[u] = g('iron_routine_state_' + u) || {};
        celebrated[u] = localStorage.getItem('iron_week_celebrated_' + u);
    });
    return { v: 1, updatedAt: dataUpdatedAt, routines, quotes, state, celebrated };
}

function applySnap(s) {
    routines = s.routines || routines;
    quotes = s.quotes || quotes;
    dataUpdatedAt = s.updatedAt || Date.now();
    saveLocal();
    ['him', 'her'].forEach(u => {
        localStorage.setItem('iron_routine_state_' + u, JSON.stringify((s.state || {})[u] || {}));
        const c = (s.celebrated || {})[u];
        if (c) localStorage.setItem('iron_week_celebrated_' + u, c);
    });
    Object.keys(quoteBags).forEach(k => delete quoteBags[k]);
    currentTab = 0;
    loadUserState(); updateSidebarUI(); ensureCats(); renderQuote(false);
    renderTabsNavigation(); renderTab(0); updateProgress();
}

// ---------- Google Drive (carpeta oculta de la app: cada cuenta tiene su propia versión) ----------
let tok = null, tokExp = 0, tc = null, pend = null, fileId = null, syncT = null, needAuth = false;
const status = t => {
    const e = $('drive-status'); if (e) e.textContent = t;
    // Aviso visible en cualquier pantalla cuando la sesión de Drive venció
    if (!needAuth) { $('drive-banner')?.remove(); return; }
    if ($('drive-banner')) return;
    const b = document.createElement('button');
    b.id = 'drive-banner'; b.type = 'button';
    b.className = 'fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-2 px-4 py-2.5 rounded-xl bg-card border border-blue-500/40 text-xs text-blue-200 shadow-xl max-w-[calc(100vw-2rem)]';
    b.innerHTML = '<i class="fa-brands fa-google-drive"></i><span>Drive desconectado · toca aquí para reconectar</span>';
    document.body.appendChild(b);
};
const hasId = () => !GOOGLE_CLIENT_ID.startsWith('PEGA_');

function initGsi() {
    if (tc || !hasId()) return;
    if (!window.google?.accounts?.oauth2) { setTimeout(initGsi, 400); return; }
    tc = google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID,
        scope: 'https://www.googleapis.com/auth/drive.appdata',
        callback: r => {
            if (r.error) { pend?.rej(new Error(r.error)); return; }
            tok = r.access_token; tokExp = Date.now() + (r.expires_in - 60) * 1000;
            localStorage.setItem(LINK_KEY, '1'); pend?.res(tok);
        },
        error_callback: e => pend?.rej(new Error(e.type))
    });
    if (localStorage.getItem(LINK_KEY)) driveSync(true);
}

const getToken = () => new Promise((res, rej) => {
    if (tok && Date.now() < tokExp) return res(tok);
    if (!tc) return rej(new Error('gsi'));
    pend = { res, rej };
    tc.requestAccessToken({ prompt: localStorage.getItem(LINK_KEY) ? '' : 'consent' });
});

async function api(path, opt = {}) {
    const r = await fetch('https://www.googleapis.com' + path, { ...opt, headers: { Authorization: 'Bearer ' + tok, ...(opt.headers || {}) } });
    if (!r.ok) throw new Error(r.status);
    return r.json();
}

async function upload() {
    if (!dataUpdatedAt) { dataUpdatedAt = Date.now(); saveLocal(); }
    const body = JSON.stringify(snap());
    if (fileId) {
        await api(`/upload/drive/v3/files/${fileId}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body });
        return;
    }
    const b = 'iron' + Date.now();
    const mp = `--${b}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify({ name: DRIVE_FILE, parents: ['appDataFolder'] })}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${b}--`;
    fileId = (await api('/upload/drive/v3/files?uploadType=multipart&fields=id', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body: mp })).id;
}

// pull=true: si lo de Drive es más reciente, lo trae; si no (o no existe), sube lo local
async function driveSync(pull) {
    try {
        await getToken();
        status('Sincronizando…');
        const q = encodeURIComponent(`name='${DRIVE_FILE}'`);
        const r = await api(`/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id)`);
        fileId = r.files[0]?.id || null;
        if (pull && fileId) {
            const remote = await api(`/drive/v3/files/${fileId}?alt=media`);
            if ((remote.updatedAt || 0) > dataUpdatedAt) { applySnap(remote); status('Sincronizado con Drive ✓'); return; }
        }
        await upload();
        status('Guardado en Drive ✓');
    } catch (e) {
        // El token de Google dura 1 h y renovarlo abre un popup que el navegador solo permite tras un toque.
        needAuth = !!localStorage.getItem(LINK_KEY);
        status(needAuth ? 'Sesión de Drive vencida — toca cualquier parte para reconectar' : 'Drive desconectado — toca “Sincronizar”');
    }
}

// Reconexión con un toque: si la sesión venció, el siguiente clic renueva el token y sincroniza
document.addEventListener('click', e => {
    if (!needAuth || e.target.closest('#drive-btn')) return;
    needAuth = false;
    driveSync(true);
}, true);

function queueSync() {
    if (!localStorage.getItem(LINK_KEY)) return;
    status('Guardando…');
    clearTimeout(syncT);
    syncT = setTimeout(() => driveSync(false), 1500);
}

// ---------- Formulario modal genérico ----------
function openForm(title, fields, onSave, onDelete) {
    const cats = quoteCategories.filter(c => c !== 'Todas');
    const m = document.createElement('div');
    m.className = 'fixed inset-0 z-[70] bg-black/70 flex items-center justify-center p-4';
    m.innerHTML = `
        <form class="bg-card border border-gray-700 rounded-2xl p-5 w-full max-w-md max-h-[90vh] overflow-y-auto space-y-3">
            <h3 class="font-serif text-white text-lg">${title}</h3>
            ${fields.map((f, i) => `
                <label class="block text-xs text-gray-400">${f.label}
                    ${f.area
                        ? `<textarea name="${f.k}" rows="3" class="${INPUT}">${escapeHTML(f.v)}</textarea>`
                        : `<input name="${f.k}" value="${escapeHTML(f.v)}" ${f.ph ? `placeholder="${escapeHTML(f.ph)}"` : ''} ${f.list ? 'list="dl-cat"' : ''} ${i === 0 ? 'required' : ''} class="${INPUT}">`}
                </label>
                ${f.emojis ? `<div class="flex flex-wrap gap-1 -mt-1">${f.emojis.map(em =>
                    `<button type="button" data-emoji="${em}" data-for="${f.k}" class="w-9 h-9 text-lg rounded-lg bg-gray-800/60 border border-gray-700 hover:border-blue-500 active:scale-95">${em}</button>`).join('')}</div>` : ''}`).join('')}
            <datalist id="dl-cat">${cats.map(c => `<option value="${escapeHTML(c)}">`).join('')}</datalist>
            <div class="flex items-center gap-2 pt-2">
                ${onDelete ? '<button type="button" data-del class="px-3 py-2 text-xs rounded-lg bg-red-500/10 text-red-400 border border-red-500/20">Eliminar</button>' : ''}
                <span class="flex-1"></span>
                <button type="button" data-cancel class="px-3 py-2 text-xs rounded-lg bg-gray-800 text-gray-300 border border-gray-700">Cancelar</button>
                <button type="submit" class="px-4 py-2 text-xs rounded-lg bg-blue-600 text-white font-semibold">Guardar</button>
            </div>
        </form>`;
    document.body.appendChild(m);
    const close = () => m.remove();
    m.addEventListener('mousedown', e => { if (e.target === m) close(); });
    m.querySelector('[data-cancel]').onclick = close;
    if (onDelete) m.querySelector('[data-del]').onclick = () => { close(); onDelete(); };
    m.querySelectorAll('[data-emoji]').forEach(b => b.onclick = () => {
        m.querySelector(`[name="${b.dataset.for}"]`).value = b.dataset.emoji;
    });
    m.querySelector('form').onsubmit = e => {
        e.preventDefault();
        onSave(Object.fromEntries(new FormData(e.target)));
        close();
    };
    m.querySelector('input,textarea')?.focus();
}

// ---------- Ejercicios y días ----------
const refresh = () => { renderTabsNavigation(); renderTab(currentTab); updateProgress(); };
const exFields = (e = {}) => [
    { k: 'name', label: 'Nombre', v: e.name || '' },
    { k: 'series', label: 'Series', v: e.series || '3 series x 8-12 reps' },
    { k: 'machine', label: 'Máquina', v: e.machine || '' },
    { k: 'hint', label: 'Hint', v: e.hint || '', area: 1 }
];

function addExercise() {
    const d = routines[currentUser].data[currentTab];
    openForm('Agregar ejercicio', exFields(), v => {
        d.exercises.push({ id: 'ex_' + Date.now().toString(36), ...v });
        persistAll(); refresh();
    });
}

function editExercise(i) {
    const d = routines[currentUser].data[currentTab], e = d.exercises[i];
    openForm('Editar ejercicio', exFields(e),
        v => { Object.assign(e, v); persistAll(); refresh(); },
        () => {
            if (!confirm('¿Eliminar este ejercicio?')) return;
            d.exercises.splice(i, 1); delete checkedState[e.id];
            saveUserState(); refresh();
        });
}

// El ícono de un día puede ser una clase de FontAwesome ("fa-...") o un emoji
const isFa = s => /^fa-/.test(s || '');
const EMOJIS = ['💪', '🏋️', '🦵', '🍑', '🔥', '⚡', '🛡️', '🏃', '🧘', '❤️', '🎯', '🥊', '🚴', '🤸', '⭐', '🏆'];

const dayFields = d => [
    { k: 'day', label: 'Nombre de la pestaña', v: d.day || '' },
    { k: 'icon', label: 'Emoji (escribe uno o elige abajo)', v: isFa(d.icon) ? '' : (d.icon || ''), ph: isFa(d.icon) ? 'Vacío = ícono actual' : '💪', emojis: EMOJIS },
    { k: 'title', label: 'Título del día', v: d.title || '' },
    { k: 'focus', label: 'Enfoque', v: d.focus || '' }
];
// Si el emoji queda vacío se conserva el ícono que ya tenía
const cleanDay = v => { v.icon = v.icon.trim(); if (!v.icon) delete v.icon; return v; };

function addDay() {
    const days = routines[currentUser].data;
    openForm('Nuevo día', dayFields({ day: 'Día ' + (days.length + 1) }), v => {
        days.push({ icon: 'fa-dumbbell', ...cleanDay(v), exercises: [] });
        currentTab = days.length - 1;
        persistAll(); refresh();
    });
}

// Mueve el día activo a la izquierda (-1) o derecha (+1)
function moveDay(dir) {
    const days = routines[currentUser].data, j = currentTab + dir;
    if (j < 0 || j >= days.length) return;
    [days[currentTab], days[j]] = [days[j], days[currentTab]];
    persistAll();
    renderTabsNavigation(); switchTab(j); updateProgress();
}

// Mueve un ejercicio del día activo arriba (-1) o abajo (+1)
function moveExercise(i, dir) {
    const ex = routines[currentUser].data[currentTab].exercises, j = i + dir;
    if (j < 0 || j >= ex.length) return;
    [ex[i], ex[j]] = [ex[j], ex[i]];
    persistAll(); refresh();
}

function editDay() {
    const days = routines[currentUser].data, d = days[currentTab];
    openForm('Editar día', dayFields(d),
        v => { Object.assign(d, cleanDay(v)); persistAll(); refresh(); },
        days.length > 1 ? () => {
            if (!confirm('¿Eliminar este día completo?')) return;
            d.exercises.forEach(e => delete checkedState[e.id]);
            days.splice(currentTab, 1); currentTab = 0;
            saveUserState(); refresh();
        } : null);
}

// Añade botones de edición después de cada render
const _renderTab = renderTab;
renderTab = function (i) {
    _renderTab(i);
    const cards = document.querySelectorAll('#workout-container .ex-card');
    const stop = 'event.preventDefault();event.stopPropagation();';
    const arrow = (n, dir, icon, show) => `<button type="button" aria-label="${dir < 0 ? 'Subir' : 'Bajar'} ejercicio" ${show ? '' : 'disabled'} class="p-1 text-[11px] text-gray-500 hover:text-white ${show ? '' : 'invisible'}" onclick="${stop}moveExercise(${n},${dir})"><i class="fa-solid ${icon}"></i></button>`;
    cards.forEach((c, n) => {
        c.insertAdjacentHTML('beforeend', `
            <div class="self-start shrink-0 flex flex-col items-center -my-1">
                ${arrow(n, -1, 'fa-chevron-up', n > 0)}
                <button type="button" aria-label="Editar ejercicio" class="p-1.5 text-gray-500 hover:text-white" onclick="${stop}editExercise(${n})"><i class="fa-solid fa-pen"></i></button>
                ${arrow(n, 1, 'fa-chevron-down', n < cards.length - 1)}
            </div>`);
    });
    const total = routines[currentUser].data.length;
    $('workout-container').insertAdjacentHTML('beforeend', `
        <div class="flex gap-2 pt-2">
            <button type="button" onclick="addExercise()" class="${BTN} flex-1 justify-center py-2.5"><i class="fa-solid fa-plus"></i> Agregar ejercicio</button>
            <button type="button" onclick="moveDay(-1)" ${i > 0 ? '' : 'disabled'} aria-label="Mover día a la izquierda" class="${BTN} py-2.5 disabled:opacity-30"><i class="fa-solid fa-chevron-left"></i></button>
            <button type="button" onclick="editDay()" class="${BTN} py-2.5"><i class="fa-solid fa-pen"></i> Editar día</button>
            <button type="button" onclick="moveDay(1)" ${i < total - 1 ? '' : 'disabled'} aria-label="Mover día a la derecha" class="${BTN} py-2.5 disabled:opacity-30"><i class="fa-solid fa-chevron-right"></i></button>
        </div>`);
};

const _tabs = renderTabsNavigation;
renderTabsNavigation = function () {
    _tabs();
    // Días con emoji: cambia el <i> de FontAwesome por el emoji
    const days = routines[currentUser].data;
    document.querySelectorAll('#tabs-container .tab-btn').forEach((b, n) => {
        const ic = days[n]?.icon, el = b.querySelector('.tab-icon');
        if (!el || !ic || isFa(ic)) return;
        const s = document.createElement('span');
        s.className = 'tab-icon tab-emoji';
        s.textContent = ic;
        el.replaceWith(s);
    });
    $('tabs-container').insertAdjacentHTML('beforeend', `<button type="button" onclick="addDay()" class="tab-btn shrink-0" aria-label="Agregar día"><i class="fa-solid fa-plus"></i></button>`);
};

const _sidebarUI = updateSidebarUI;
updateSidebarUI = function () {
    _sidebarUI();
    ['him', 'her'].forEach(u => {
        const days = routines[u].data;
        const n = days.reduce((a, d) => a + d.exercises.length, 0);
        const sub = document.querySelector(`#btn-routine-${u} .text-gray-400`);
        if (sub) sub.textContent = `${days.length} días · ${n} ejercicios`;
    });
};

// ---------- Frases ----------
const PAL = ['#22D3EE', '#FB7185', '#A3E635', '#E879F9', '#FACC15', '#2DD4BF'];

// Registra categorías nuevas (icono/color) y reconstruye los chips
function ensureCats() {
    quotes.forEach(q => {
        if (!QUOTE_CATEGORY_META[q.cat]) {
            QUOTE_CATEGORY_META[q.cat] = { icon: 'fa-feather', color: PAL[quoteCategories.length % PAL.length] };
            quoteCategories.push(q.cat);
        }
    });
    buildQuoteCategories();
}

function showQuote(q) {
    Object.keys(quoteBags).forEach(k => delete quoteBags[k]);
    if (!getQuotesByCategory(activeQuoteCategory).length) { activeQuoteCategory = 'Todas'; syncQuoteCategoryUI(false); }
    if (q) quoteBags[activeQuoteCategory] = [q];
    renderQuote(true);
}

function editQuote(add) {
    const q = add ? {} : currentQuote;
    if (!add && !q) return;
    const { name, work } = splitAuthor(q.author || '');
    openForm(add ? 'Nueva frase' : 'Editar frase', [
        { k: 'text', label: 'Frase', v: q.text || '', area: 1 },
        { k: 'name', label: '¿Quién lo dijo?', v: name || '' },
        { k: 'work', label: 'Obra / fuente (opcional)', v: work || '' },
        { k: 'cat', label: 'Categoría (escribe una nueva si quieres)', v: q.cat || (activeQuoteCategory !== 'Todas' ? activeQuoteCategory : ''), list: 1 }
    ], v => {
        const o = {
            text: v.text.trim(),
            author: v.name.trim() + (v.work.trim() ? ` (${v.work.trim()})` : ''),
            cat: v.cat.trim() || 'Existencia'
        };
        if (add) quotes.push(o); else Object.assign(q, o);
        ensureCats(); persistAll(); showQuote(add ? o : q);
    }, add ? null : () => {
        if (!confirm('¿Eliminar esta frase?')) return;
        quotes.splice(quotes.indexOf(q), 1);
        ensureCats(); persistAll(); showQuote(null);
    });
}

// ---------- Interfaz extra (frases + panel de Drive) ----------
window.addEventListener('DOMContentLoaded', () => {
    ensureCats();
    updateSidebarUI();

    const next = $('btn-next-quote');
    const wrap = document.createElement('div');
    wrap.className = 'flex gap-1.5';
    next.before(wrap);
    wrap.insertAdjacentHTML('beforeend',
        `<button type="button" class="${BTN}" onclick="editQuote(false)" aria-label="Editar frase"><i class="fa-solid fa-pen"></i></button>
         <button type="button" class="${BTN}" onclick="editQuote(true)" aria-label="Nueva frase"><i class="fa-solid fa-plus"></i></button>`);
    wrap.appendChild(next);

    const foot = $('sidebar').lastElementChild;
    foot.insertAdjacentHTML('afterbegin', `
        <div class="space-y-2 mb-4">
            <button id="drive-btn" type="button" class="w-full py-2 rounded-lg bg-blue-600/20 text-blue-300 border border-blue-500/30 text-xs font-semibold"><i class="fa-brands fa-google-drive"></i> Google Drive: sincronizar</button>
            <div id="drive-status" class="text-[10px] text-gray-500">${localStorage.getItem(LINK_KEY) ? 'Reconectando…' : 'Guardado solo en este dispositivo'}</div>
            <div class="flex gap-2">
                <button id="exp-btn" type="button" class="${BTN} flex-1 justify-center">Exportar</button>
                <button id="imp-btn" type="button" class="${BTN} flex-1 justify-center">Importar</button>
            </div>
        </div>`);

    $('drive-btn').onclick = () => {
        if (!hasId()) { alert('Falta pegar tu GOOGLE_CLIENT_ID al inicio de editor.js.'); return; }
        initGsi(); driveSync(true);
    };
    $('exp-btn').onclick = () => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([JSON.stringify(snap(), null, 2)], { type: 'application/json' }));
        a.download = 'iron-mind-backup.json';
        a.click();
    };
    $('imp-btn').onclick = () => {
        const i = document.createElement('input');
        i.type = 'file'; i.accept = '.json';
        i.onchange = async () => {
            try { applySnap(JSON.parse(await i.files[0].text())); persistAll(); }
            catch (e) { alert('Archivo inválido'); }
        };
        i.click();
    };
    initGsi();
});