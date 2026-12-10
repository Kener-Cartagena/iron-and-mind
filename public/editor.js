// ============================================================ //
//  FORJA & MENTE — editor.js                                    //
//  Edición de ejercicios / días / frases + sync con Google Drive //
// ============================================================ //

// 1) PEGA AQUÍ tu OAuth Client ID de Google Cloud (tipo "Web application")
const GOOGLE_CLIENT_ID = '971301964521-87cood5ag26dviarf73u3p38934d2oic.apps.googleusercontent.com';

const DRIVE_FILE = 'iron-mind-data.json', DRIVE_BACKUP = 'iron-mind-data.backup.json';
const LINK_KEY = 'iron_drive_linked', TOK_KEY = 'iron_drive_token', BASE_KEY = 'iron_drive_base';
const DIRTY_KEY = 'iron_drive_dirty', BACKUP_KEY = 'iron_local_backup', DAYBK_KEY = 'iron_drive_backup_day';
const BTN = 'text-xs text-gray-400 hover:text-white transition flex items-center gap-1.5 bg-gray-800/60 px-2.5 py-1 rounded-md border border-gray-700 active:scale-95';
const INPUT = 'mt-1 w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-100 focus:outline-none focus:border-blue-500';
const $ = id => document.getElementById(id);

// ---------- Persistencia local ----------
function saveLocal() {
    try { localStorage.setItem(DATA_KEY, JSON.stringify({ routines, quotes, profile, updatedAt: dataUpdatedAt })); } catch (e) { /* noop */ }
}

// Cada cambio se guarda en el dispositivo y, si está conectado a Drive, se sube.
// Todo cambio llega desde un toque, así que si la sesión venció se puede abrir el login ahí mismo.
let edits = 0;
function persistAll() {
    dataUpdatedAt = Date.now(); edits++; saveLocal();
    if (!linked()) return;
    localStorage.setItem(DIRTY_KEY, '1');
    if (tokValid()) queueSync();
    else if (!authSkipped) reconnect();
    else { needAuth = true; status('Cambio guardado en este dispositivo · toca el aviso para subirlo a Drive'); }
}

const _save = saveUserState;  saveUserState = function () { _save(); persistAll(); };
const _reset = resetRoutine;  resetRoutine = function () { _reset(); persistAll(); };

// Todo lo que se guarda en Drive (perfil, rutinas, frases, casillas y celebraciones)
function snap() {
    const g = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
    const state = {}, celebrated = {};
    ROUTINE_IDS.filter(id => routines[id]).forEach(id => {
        state[id] = g('iron_routine_state_' + id) || {};
        celebrated[id] = localStorage.getItem('iron_week_celebrated_' + id);
    });
    return { v: 2, updatedAt: dataUpdatedAt, profile, routines, quotes, state, celebrated };
}

// Aplica un respaldo (de Drive o de "Importar"). Los de la versión vieja (Él / Ella) se convierten.
function applySnap(s) {
    s = migrateData(s);
    routines = s.routines?.r1 ? s.routines : routines;
    quotes = s.quotes || quotes;
    profile = s.profile || profile;
    dataUpdatedAt = s.updatedAt || Date.now();
    saveLocal();
    ROUTINE_IDS.forEach(id => {
        const st = (s.state || {})[id], c = (s.celebrated || {})[id];
        if (routines[id]) localStorage.setItem('iron_routine_state_' + id, JSON.stringify(st || {}));
        else localStorage.removeItem('iron_routine_state_' + id);
        if (c) localStorage.setItem('iron_week_celebrated_' + id, c);
        else localStorage.removeItem('iron_week_celebrated_' + id);
    });
    if (!routines[currentRoutine]) { currentRoutine = 'r1'; localStorage.setItem('iron_active_routine', 'r1'); }
    if (profile) $('profile-welcome')?.remove();
    applyPalette();
    Object.keys(quoteBags).forEach(k => delete quoteBags[k]);
    currentTab = 0;
    loadUserState(); updateSidebarUI(); ensureCats(); renderQuote(false);
    renderTabsNavigation(); renderTab(0); updateProgress();
}

// ---------- Google Drive (carpeta oculta de la app: cada cuenta tiene su propia versión) ----------
// Regla de oro: lo que ya está en Drive manda. Este dispositivo solo sube cuando
//   · la cuenta todavía no tiene nada en Drive (primera vez), o
//   · ya trajo lo de Drive antes y desde entonces solo cambió aquí.
// Un dispositivo nuevo, o que viene de otra cuenta, SIEMPRE trae lo de Drive (nunca sube la rutina por defecto).
const readJSON = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const linked = () => !!localStorage.getItem(LINK_KEY);
const todayStr = () => new Date().toISOString().slice(0, 10);

// El token de Google dura 1 h. Se guarda en el dispositivo para que, si el navegador recarga
// la página al volver de otra app, siga conectado sin pedir nada hasta que venza.
let tok = null, tokExp = 0, acct = null;
const savedTok = readJSON(TOK_KEY);
if (savedTok && savedTok.exp > Date.now()) ({ tok, exp: tokExp, acct = null } = savedTok);
const tokValid = () => !!tok && Date.now() < tokExp;
const keepTok = () => localStorage.setItem(TOK_KEY, JSON.stringify({ tok, exp: tokExp, acct }));
const dropTok = () => { tok = null; tokExp = 0; acct = null; localStorage.removeItem(TOK_KEY); };

let tc = null, pend = null, syncT = null, syncing = null, again = false;
let needAuth = false;     // la sesión venció: el próximo toque reconecta
let authSkipped = false;  // cerraste el login (p. ej. sin internet): ya no se insiste hasta que toques el aviso

const status = t => {
    const e = $('drive-status');
    if (e) e.textContent = acct?.email && linked() ? `${t} · ${acct.email}` : t;
    $('drive-switch')?.classList.toggle('hidden', !linked());
    // Aviso visible en cualquier pantalla cuando hace falta reconectar
    if (!needAuth) { $('drive-banner')?.remove(); return; }
    if ($('drive-banner')) return;
    const b = document.createElement('button');
    b.id = 'drive-banner'; b.type = 'button';
    b.className = 'fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-2 px-4 py-2.5 rounded-xl bg-card border border-blue-500/40 text-xs text-blue-200 shadow-xl max-w-[calc(100vw-2rem)]';
    b.innerHTML = '<i class="fa-brands fa-google-drive"></i><span>Sesión de Drive vencida · toca para reconectar</span>';
    document.body.appendChild(b);
};
const hasId = () => !GOOGLE_CLIENT_ID.startsWith('PEGA_');

function initGsi() {
    if (tc || !hasId()) return;
    if (!window.google?.accounts?.oauth2) { setTimeout(initGsi, 400); return; }
    const settle = (ok, v) => { const p = pend; pend = null; if (p) (ok ? p.res : p.rej)(v); };
    tc = google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID,
        scope: 'https://www.googleapis.com/auth/drive.appdata',
        callback: r => {
            if (r.error) { settle(false, new Error(r.error)); return; }
            tok = r.access_token; tokExp = Date.now() + (r.expires_in - 60) * 1000;
            acct = null;  // se vuelve a comprobar qué cuenta es (pudo cambiar)
            keepTok(); settle(true, tok);
        },
        error_callback: e => settle(false, new Error(e.type))
    });
    if (!linked()) return;
    if (tokValid()) driveSync();
    else { needAuth = true; status('Sesión de Drive vencida — toca la pantalla para reconectar'); }
}

// Abre el login de Google. Solo se llama desde un toque (si no, el navegador bloquea la ventana).
// choose=true: deja elegir otra cuenta.
function getToken(choose) {
    if (!choose && tokValid()) return Promise.resolve(tok);
    if (!tc) return Promise.reject(new Error('gsi'));
    if (pend) return pend.p;
    let res, rej;
    const p = new Promise((a, b) => { res = a; rej = b; });
    pend = { p, res, rej };
    setTimeout(() => { if (pend?.p === p) { pend = null; rej(new Error('timeout')); } }, 120000);
    const hint = readJSON(BASE_KEY)?.email;
    const o = choose ? { prompt: 'select_account' } : { prompt: linked() ? '' : 'consent' };
    if (!choose && hint) o.login_hint = hint;  // reconecta sin volver a elegir cuenta
    tc.requestAccessToken(o);
    return p;
}

function reconnect(choose) {
    needAuth = false;
    status('Conectando con Google…');
    getToken(choose).then(() => { authSkipped = false; return driveSync(); }, e => {
        if (e.message === 'gsi') { needAuth = linked(); status('Cargando Google… vuelve a tocar en un momento'); return; }
        authSkipped = true;
        needAuth = linked();
        status(linked() ? 'No se conectó — tus cambios quedan en este dispositivo hasta reconectar'
            : 'Drive desconectado — toca “Sincronizar”');
    });
}

async function api(path, opt = {}) {
    const r = await fetch('https://www.googleapis.com' + path, { ...opt, headers: { Authorization: 'Bearer ' + tok, ...(opt.headers || {}) } });
    if (r.status === 401) { dropTok(); throw new Error('auth'); }
    if (!r.ok) throw new Error('http ' + r.status);
    return r.json();
}

async function account() {
    if (acct) return acct;
    const u = (await api('/drive/v3/about?fields=user(emailAddress,permissionId)')).user;
    acct = { id: u.permissionId, email: u.emailAddress };
    keepTok();
    return acct;
}

async function findFile(name) {
    const q = encodeURIComponent(`name='${name}'`);
    const r = await api(`/drive/v3/files?spaces=appDataFolder&q=${q}&orderBy=modifiedTime%20desc&fields=files(id,version)`);
    return r.files[0] || null;
}

async function writeFile(name, id, data) {
    const body = JSON.stringify(data), json = { 'Content-Type': 'application/json' };
    if (id) return api(`/upload/drive/v3/files/${id}?uploadType=media&fields=id,version`, { method: 'PATCH', headers: json, body });
    const b = 'iron' + Date.now();
    const mp = `--${b}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify({ name, parents: ['appDataFolder'] })}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${b}--`;
    return api('/upload/drive/v3/files?uploadType=multipart&fields=id,version', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body: mp });
}

// Qué versión de Drive vio este dispositivo por última vez, y con qué cuenta
const setBase = (me, ver, rev) => localStorage.setItem(BASE_KEY, JSON.stringify({ acct: me.id, email: me.email, ver, rev }));

// Copia de lo que hay en Drive antes de sobrescribirlo (una vez al día, o siempre que se elige lo local en un conflicto)
async function backupDrive(meta, remote, force) {
    if (!force && localStorage.getItem(DAYBK_KEY) === todayStr()) return;
    const data = remote || await api(`/drive/v3/files/${meta.id}?alt=media`);
    await writeFile(DRIVE_BACKUP, (await findFile(DRIVE_BACKUP))?.id, data);
    localStorage.setItem(DAYBK_KEY, todayStr());
}

async function push(me, meta, remote) {
    const seq = edits;
    if (!dataUpdatedAt) { dataUpdatedAt = Date.now(); saveLocal(); }
    if (meta) await backupDrive(meta, remote);
    const rev = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const f = await writeFile(DRIVE_FILE, meta?.id, { ...snap(), rev });
    setBase(me, f.version, rev);
    if (seq === edits) localStorage.removeItem(DIRTY_KEY);  // si cambiaste algo mientras subía, queda pendiente
}

function pull(me, meta, remote, keepCopy) {
    // Antes de reemplazar lo de este dispositivo, se guarda una copia (Exportar copia anterior)
    if (keepCopy) localStorage.setItem(BACKUP_KEY, JSON.stringify(snap()));
    applySnap(remote);
    localStorage.removeItem(DIRTY_KEY);
    setBase(me, meta.version, remote.rev || null);
    $('bk-btn')?.classList.remove('hidden');
}

// Pregunta qué conservar cuando cambiaron Drive (desde otro dispositivo) y este dispositivo a la vez
function askConflict() {
    return new Promise(res => {
        const m = document.createElement('div');
        m.className = 'fixed inset-0 z-[80] bg-black/70 flex items-center justify-center p-4';
        m.innerHTML = `
            <div class="bg-card border border-gray-700 rounded-2xl p-5 w-full max-w-md space-y-3">
                <h3 class="font-serif text-white text-lg">Cambios en dos lugares</h3>
                <p class="text-sm text-gray-300">Drive tiene cambios hechos desde otro dispositivo, y aquí también cambiaste cosas sin subirlas. ¿Cuál quieres conservar?</p>
                <p class="text-xs text-gray-500">Lo que no elijas se guarda como copia de respaldo, no se pierde.</p>
                <div class="flex flex-col gap-2 pt-1">
                    <button type="button" data-c="drive" class="px-4 py-2.5 text-sm rounded-lg bg-blue-600 text-white font-semibold">Usar lo de Drive</button>
                    <button type="button" data-c="local" class="px-4 py-2.5 text-sm rounded-lg bg-gray-800 text-gray-200 border border-gray-700">Usar lo de este dispositivo</button>
                </div>
            </div>`;
        m.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { m.remove(); res(b.dataset.c); });
        document.body.appendChild(m);
    });
}

async function doSync() {
    if (!tokValid()) throw new Error('auth');
    status('Sincronizando…');
    const seq = edits;
    const me = await account();
    const meta = await findFile(DRIVE_FILE);
    const base = readJSON(BASE_KEY);
    const same = base?.acct === me.id;
    const dirty = !!localStorage.getItem(DIRTY_KEY);
    localStorage.setItem(LINK_KEY, '1');

    // 1) Esta cuenta no tiene nada en Drive: primera vez, se sube lo de este dispositivo
    if (!meta) { await push(me, null); return 'Guardado en Drive ✓'; }

    // 2) Drive sigue igual que la última vez que este dispositivo lo vio
    if (same && meta.version === base.ver) {
        if (dirty) { await push(me, meta); return 'Guardado en Drive ✓'; }
        return 'Sincronizado con Drive ✓';
    }

    const remote = await api(`/drive/v3/files/${meta.id}?alt=media`);
    if (same && remote.rev && remote.rev === base.rev) {  // mismo contenido
        if (dirty) { await push(me, meta, remote); return 'Guardado en Drive ✓'; }
        setBase(me, meta.version, remote.rev);
        return 'Sincronizado con Drive ✓';
    }

    // 3) Dispositivo nuevo o que viene de otra cuenta: manda Drive, sin preguntar
    if (!same) { pull(me, meta, remote, true); return 'Datos traídos de Drive ✓'; }

    // 4) Drive cambió desde otro dispositivo
    if (dirty || seq !== edits) {
        if (await askConflict() === 'local') {
            await backupDrive(meta, remote, true);
            await push(me, meta, remote);
            return 'Guardado en Drive ✓ (lo anterior quedó como copia)';
        }
        pull(me, meta, remote, true);
        return 'Datos traídos de Drive ✓';
    }
    pull(me, meta, remote, false);
    return 'Actualizado desde Drive ✓';
}

// Nunca dos sincronizaciones a la vez: si llega otra, se repite al terminar
function driveSync() {
    if (syncing) { again = true; return syncing; }
    syncing = doSync()
        .then(msg => { needAuth = false; status(msg); })
        .catch(e => {
            if (e.message === 'auth' || !tokValid()) {
                needAuth = linked();
                status(needAuth ? 'Sesión de Drive vencida — toca la pantalla para reconectar' : 'Drive desconectado — toca “Sincronizar”');
            } else if (!navigator.onLine || e instanceof TypeError) {
                status('Sin internet — tus cambios se subirán al volver la conexión');
            } else {
                status('No se pudo sincronizar con Drive — se reintentará');
            }
        })
        .finally(() => { syncing = null; if (again) { again = false; driveSync(); } });
    return syncing;
}

// Sesión vencida: el siguiente toque (en cualquier parte) reconecta y trae lo último de Drive
// antes de dejarte cambiar nada, para no editar sobre datos viejos.
document.addEventListener('click', e => {
    if (!needAuth || e.target.closest('#drive-btn, #drive-switch')) return;
    if (authSkipped && !e.target.closest('#drive-banner')) return;  // sin internet: puedes seguir usando la app
    e.preventDefault(); e.stopPropagation();
    reconnect();
}, true);

// Al volver a la app (sin recarga): trae cambios de otros dispositivos o pide reconectar con el próximo toque
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !linked() || !tc) return;
    if (tokValid()) driveSync();
    else if (!needAuth) { needAuth = true; status('Sesión de Drive vencida — toca la pantalla para reconectar'); }
});
window.addEventListener('online', () => {
    authSkipped = false;  // volvió internet: el próximo cambio o toque ya puede reconectar
    if (linked() && tokValid()) driveSync();
});

function queueSync() {
    if (!linked()) return;
    status('Guardando…');
    clearTimeout(syncT);
    syncT = setTimeout(driveSync, 1500);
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
    const d = routines[currentRoutine].data[currentTab];
    openForm('Agregar ejercicio', exFields(), v => {
        d.exercises.push({ id: 'ex_' + Date.now().toString(36), ...v });
        persistAll(); refresh();
    });
}

function editExercise(i) {
    const d = routines[currentRoutine].data[currentTab], e = d.exercises[i];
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
    const days = routines[currentRoutine].data;
    openForm('Nuevo día', dayFields({ day: 'Día ' + (days.length + 1) }), v => {
        days.push({ icon: 'fa-dumbbell', ...cleanDay(v), exercises: [] });
        currentTab = days.length - 1;
        persistAll(); refresh();
    });
}

// Mueve el día activo a la izquierda (-1) o derecha (+1)
function moveDay(dir) {
    const days = routines[currentRoutine].data, j = currentTab + dir;
    if (j < 0 || j >= days.length) return;
    [days[currentTab], days[j]] = [days[j], days[currentTab]];
    persistAll();
    renderTabsNavigation(); switchTab(j); updateProgress();
}

// Mueve un ejercicio del día activo arriba (-1) o abajo (+1)
function moveExercise(i, dir) {
    const ex = routines[currentRoutine].data[currentTab].exercises, j = i + dir;
    if (j < 0 || j >= ex.length) return;
    [ex[i], ex[j]] = [ex[j], ex[i]];
    persistAll(); refresh();
}

function editDay() {
    const days = routines[currentRoutine].data, d = days[currentTab];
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
    const total = routines[currentRoutine].data.length;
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
    const days = routines[currentRoutine].data;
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

// ---------- Perfil (Hombre / Mujer + paleta) y rutinas (máximo 2) ----------
const sameAs = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const clearRoutineState = id => {
    localStorage.removeItem('iron_routine_state_' + id);
    localStorage.removeItem('iron_week_celebrated_' + id);
};
function showRoutine(id) {
    currentRoutine = id;
    localStorage.setItem('iron_active_routine', id);
    currentTab = 0;
    loadUserState(); updateSidebarUI(); renderTabsNavigation(); renderTab(0); updateProgress();
}
// pr.js la amplía para borrar los PR de una rutina eliminada
function dropRoutineExtras() { /* noop */ }

// Elegir perfil pone su paleta por defecto. Si la rutina 1 sigue siendo la de fábrica
// sin tocar, se cambia por la del nuevo perfil; si ya la editaste, se respeta.
function setGender(g) {
    if (profile && profile.gender === g) return;
    const old = profile?.gender || 'm';
    profile = { gender: g, palette: GENDER_PALETTE[g] };
    if (g !== old && sameAs(routines.r1, ROUTINE_TEMPLATES[old])) {
        routines.r1 = newRoutine(g);
        clearRoutineState('r1'); dropRoutineExtras('r1');
    }
    applyPalette(); persistAll();
    showRoutine(currentRoutine);
}

function setPalette(k) {
    if (!PALETTES[k]) return;
    profile = { gender: profile?.gender || 'm', palette: k };
    applyPalette(); persistAll(); updateSidebarUI();
}

// Ventana con opciones grandes (crear rutina, bienvenida)
function openChoice(title, text, opts, onPick, closable = true) {
    const m = document.createElement('div');
    m.className = 'fixed inset-0 z-[90] bg-black/80 flex items-center justify-center p-4';
    m.innerHTML = `
        <div class="bg-card border border-gray-700 rounded-2xl p-5 w-full max-w-sm space-y-3">
            <h3 class="font-serif text-white text-lg">${title}</h3>
            <p class="text-sm text-gray-300">${text}</p>
            <div class="flex flex-col gap-2 pt-1">
                ${opts.map(o => `<button type="button" data-k="${o.k}" class="${BTN} justify-start text-sm py-2.5 px-3"><i class="fa-solid ${o.icon} w-4"></i> ${escapeHTML(o.label)}</button>`).join('')}
            </div>
            ${closable ? `<div class="flex justify-end"><button type="button" data-cancel class="px-3 py-2 text-xs rounded-lg bg-gray-800 text-gray-300 border border-gray-700">Cancelar</button></div>` : ''}
        </div>`;
    document.body.appendChild(m);
    m.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { m.remove(); onPick(b.dataset.k); });
    if (closable) {
        m.querySelector('[data-cancel]').onclick = () => m.remove();
        m.addEventListener('mousedown', e => { if (e.target === m) m.remove(); });
    }
    return m;
}

function addRoutine() {
    if (routines.r2) return;
    const g = profile?.gender || 'm', other = g === 'm' ? 'f' : 'm';
    openChoice('Crear segunda rutina', '¿Con qué quieres empezar? Luego la puedes editar como quieras.', [
        { k: 'copy', icon: 'fa-copy', label: `Copia de «${routines.r1.name}»` },
        { k: g, icon: 'fa-star', label: `Plantilla: ${ROUTINE_TEMPLATES[g].name}` },
        { k: other, icon: 'fa-star', label: `Plantilla: ${ROUTINE_TEMPLATES[other].name}` },
        { k: 'empty', icon: 'fa-file', label: 'Vacía (la armas tú)' },
    ], k => {
        let r;
        if (k === 'copy') { r = structuredClone(routines.r1); r.name = 'Copia de ' + r.name; }
        else if (k === 'empty') r = { name: 'Rutina 2', data: [{ day: 'Día 1', icon: 'fa-dumbbell', title: 'Día 1', focus: '', exercises: [] }] };
        else r = newRoutine(k);
        routines.r2 = r;
        clearRoutineState('r2'); dropRoutineExtras('r2');
        persistAll();
        showRoutine('r2');
        toggleSidebar();
    });
}

// Renombrar (y, para la segunda, eliminar) una rutina
function editRoutine(id) {
    const r = routines[id];
    openForm('Editar rutina', [{ k: 'name', label: 'Nombre de la rutina', v: r.name }],
        v => { r.name = v.name.trim() || r.name; persistAll(); updateSidebarUI(); },
        id === 'r1' ? null : () => {
            if (!confirm(`¿Eliminar la rutina «${r.name}»? También se borran sus casillas y sus PR.`)) return;
            delete routines[id];
            clearRoutineState(id); dropRoutineExtras(id);
            persistAll();
            showRoutine(currentRoutine === id ? 'r1' : currentRoutine);
        });
}

// Primera vez en este dispositivo: elegir perfil (pone la rutina y los colores de ese perfil)
function showWelcome() {
    const m = openChoice('Elige tu perfil',
        'Empiezas con la rutina y los colores de tu perfil. Puedes cambiar ambos cuando quieras desde el menú ☰.', [
            { k: 'm', icon: 'fa-person', label: 'Hombre' },
            { k: 'f', icon: 'fa-person-dress', label: 'Mujer' },
        ], g => setGender(g), false);
    m.id = 'profile-welcome';
}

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
    if (!profile) showWelcome();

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
            <div id="drive-status" class="text-[10px] text-gray-500 break-all">${linked() ? 'Conectando…' : 'Guardado solo en este dispositivo'}</div>
            <button id="drive-switch" type="button" class="${linked() ? '' : 'hidden '}text-[10px] text-blue-300/80 underline">Cambiar de cuenta de Google</button>
            <div class="flex gap-2">
                <button id="exp-btn" type="button" class="${BTN} flex-1 justify-center">Exportar</button>
                <button id="imp-btn" type="button" class="${BTN} flex-1 justify-center">Importar</button>
            </div>
            <button id="bk-btn" type="button" class="${localStorage.getItem(BACKUP_KEY) ? '' : 'hidden '}text-[10px] text-gray-500 underline">Descargar copia anterior de este dispositivo</button>
        </div>`);

    $('drive-btn').onclick = () => {
        if (!hasId()) { alert('Falta pegar tu GOOGLE_CLIENT_ID al inicio de editor.js.'); return; }
        initGsi(); reconnect();
    };
    // Otra cuenta: si ya tiene datos en Drive se traen; si está vacía, se sube lo de aquí
    $('drive-switch').onclick = () => { initGsi(); reconnect(true); };
    const download = (data, name) => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
        a.download = name;
        a.click();
    };
    $('exp-btn').onclick = () => download(snap(), 'iron-mind-backup.json');
    // Lo que había en este dispositivo antes de traer lo de Drive (se recupera con "Importar")
    $('bk-btn').onclick = () => download(readJSON(BACKUP_KEY), 'iron-mind-copia-anterior.json');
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