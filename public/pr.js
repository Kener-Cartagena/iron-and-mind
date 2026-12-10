// ============================================================ //
//  FORJA & MENTE — pr.js                                        //
//  Récords personales (PR) por ejercicio                        //
//  Cargar DESPUÉS de editor.js (se engancha a sus funciones).   //
// ============================================================ //
(function () {
    'use strict';

    const PR_KEY = 'iron_pr_v1';
    const KG_PER_LB = 0.45359237;
    const MAX_LOG = 40;                       // registros máximos por ejercicio

    // ============================= //
    // Datos                          //
    // ============================= //
    // store = { v, unit: 'kg'|'lb', log: { r1: { [exId]: [{ t, d, w(kg), r }] }, r2: {...} }, work: { r1: {...} } }
    // El peso se guarda SIEMPRE en kg; kg/lb es solo cómo se muestra.
    const blank = () => ({ v: 2, unit: 'kg', log: {}, work: {} });

    function readStore() {
        try {
            const d = JSON.parse(localStorage.getItem(PR_KEY));
            if (d && d.log) {
                d.unit = d.unit === 'lb' ? 'lb' : 'kg';
                d.work = d.work || {};
                // Versión vieja (Él / Ella): los PR de "Él" pasan a la rutina 1 y los de "Ella" se borran
                if (d.log.him || d.log.her || d.work.him || d.work.her) {
                    d.log = { r1: d.log.him || {} };
                    d.work = { r1: d.work.him || {} };
                    d.v = 2;
                    try { localStorage.setItem(PR_KEY, JSON.stringify(d)); } catch (e) { /* noop */ }
                }
                return d;
            }
        } catch (e) { /* datos corruptos: se empieza limpio */ }
        return blank();
    }
    let store = readStore();

    function writeStore() {
        try { localStorage.setItem(PR_KEY, JSON.stringify(store)); } catch (e) { /* noop */ }
        persistAll();                         // de editor.js: marca fecha, guarda y sincroniza con Drive
    }

    const toKg = (v, u) => u === 'lb' ? v * KG_PER_LB : v;
    const fromKg = (kg, u) => u === 'lb' ? kg / KG_PER_LB : kg;
    const fmt = n => String(Math.round(n * 10) / 10);

    // 1RM estimado (Epley). Con 1 rep, el peso ES tu máximo.
    const e1rm = e => e.r <= 1 ? e.w : e.w * (1 + e.r / 30);

    const peek = id => (store.log[currentRoutine] || {})[id] || [];
    function entriesOf(id) {
        const user = store.log[currentRoutine] || (store.log[currentRoutine] = {});
        return user[id] || (user[id] = []);
    }
    const sorted = id => peek(id).slice().sort((a, b) => a.d.localeCompare(b.d) || a.t - b.t);

    // El PR es la mejor serie por 1RM estimado (a igualdad, la más antigua)
    function bestOf(id) {
        let best = null;
        sorted(id).forEach(e => { if (!best || e1rm(e) > e1rm(best) + 1e-9) best = e; });
        return best;
    }

    // Peso de trabajo: el peso "normal" con el que haces tus series (solo el actual)
    const workOf = id => (store.work[currentRoutine] || {})[id] || null;
    function setWork(id, kg) {
        const m = store.work[currentRoutine] || (store.work[currentRoutine] = {});
        if (kg > 0) m[id] = { w: Math.round(kg * 1000) / 1000, d: today() };
        else delete m[id];
        writeStore();
    }

    function addEntry(id, weight, reps, date) {
        const prev = bestOf(id);
        const list = entriesOf(id);
        const entry = { t: Date.now(), d: date, w: Math.round(toKg(weight, store.unit) * 1000) / 1000, r: reps };
        list.push(entry);

        if (list.length > MAX_LOG) {          // recorta lo más viejo, nunca el PR
            const best = bestOf(id);
            const old = sorted(id).find(e => e !== best);
            if (old) list.splice(list.indexOf(old), 1);
        }
        writeStore();
        const isPR = !prev || e1rm(entry) > e1rm(prev) + 1e-4;
        return { entry, prev, isPR };
    }

    function removeEntry(id, t) {
        const list = entriesOf(id);
        const i = list.findIndex(e => e.t === t);
        if (i > -1) list.splice(i, 1);
        writeStore();
    }

    // ============================= //
    // Utilidades                     //
    // ============================= //
    function today() {
        const n = new Date();
        return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
    }

    function dateLabel(d) {
        const dt = new Date(d + 'T00:00:00');
        if (isNaN(dt)) return '';
        const opt = { day: 'numeric', month: 'short' };
        if (dt.getFullYear() !== new Date().getFullYear()) opt.year = 'numeric';
        return dt.toLocaleDateString('es', opt).replace(/\./g, '');
    }

    // Cardio / planchas (tiempo) no llevan PR de peso
    const isPRable = ex => !/\b(min|minutos?|seg)\b/i.test(ex.series || '');

    const findEx = id => routines[currentRoutine].data[currentTab].exercises.find(e => e.id === id);

    // ============================= //
    // Etiqueta PR en cada tarjeta    //
    // ============================= //
    function paintRow(row) {
        const id = row.dataset.ex;
        const best = bestOf(id), work = workOf(id);
        const u = store.unit;

        const workPill = work
            ? `<button type="button" class="pr-pill pr-work" data-kind="work" title="${escapeHTML(dateLabel(work.d))}" aria-label="Peso de trabajo: ${fmt(fromKg(work.w, u))} ${u}. Toca para editar">
                   <i class="fa-solid fa-dumbbell"></i>
                   <span class="pr-tag">TRABAJO</span>
                   <span class="pr-val">${fmt(fromKg(work.w, u))}<small>${u}</small></span>
               </button>`
            : `<button type="button" class="pr-pill pr-work is-empty" data-kind="work" aria-label="Registrar peso de trabajo">
                   <i class="fa-solid fa-dumbbell"></i><span>Peso de trabajo</span>
               </button>`;

        const prPill = best
            ? `<button type="button" class="pr-pill" data-kind="pr" title="${escapeHTML(dateLabel(best.d))}" aria-label="Récord personal: ${fmt(fromKg(best.w, u))} ${u} por ${best.r}. Toca para editar">
                   <i class="fa-solid fa-trophy"></i>
                   <span class="pr-tag">PR</span>
                   <span class="pr-val">${fmt(fromKg(best.w, u))}<small>${u}</small></span>
                   <span class="pr-reps">× ${best.r}</span>
                   ${best.r > 1 ? `<span class="pr-est">≈ ${Math.round(fromKg(e1rm(best), u))} 1RM</span>` : ''}
               </button>`
            : `<button type="button" class="pr-pill is-empty" data-kind="pr" aria-label="Registrar récord personal">
                   <i class="fa-solid fa-trophy"></i><span>Registrar PR</span>
               </button>`;

        row.innerHTML = workPill + prPill;
    }

    function decorate(index) {
        const day = routines[currentRoutine].data[index];
        if (!day) return;
        document.querySelectorAll('#workout-container .ex-card').forEach((card, n) => {
            const ex = day.exercises[n];
            const body = card.querySelector('.ex-body');
            if (!ex || !body || !isPRable(ex)) return;

            const row = document.createElement('div');
            row.className = 'pr-row';
            row.dataset.ex = ex.id;
            // La tarjeta es un <label>: evitamos que el clic marque/desmarque el ejercicio
            row.addEventListener('click', e => {
                e.preventDefault();
                e.stopPropagation();
                const pill = e.target.closest('.pr-pill');
                if (pill) (pill.dataset.kind === 'work' ? openWorkSheet : openSheet)(ex.id);
            });
            body.appendChild(row);
            paintRow(row);
        });
    }

    const repaintRows = () => document.querySelectorAll('.pr-row').forEach(paintRow);

    // ============================= //
    // Aviso (toast)                  //
    // ============================= //
    function toast(html, kind) {
        let t = document.getElementById('pr-toast');
        if (!t) {
            t = document.createElement('div');
            t.id = 'pr-toast';
            t.setAttribute('role', 'status');
            document.body.appendChild(t);
        }
        t.className = 'pr-toast' + (kind ? ' is-' + kind : '');
        t.innerHTML = html;
        void t.offsetWidth;
        t.classList.add('show');
        clearTimeout(t._h);
        t._h = setTimeout(() => t.classList.remove('show'), 3600);
    }

    // ============================= //
    // Hoja de registro (modal)       //
    // ============================= //
    function currentHTML(id) {
        const best = bestOf(id), u = store.unit;
        if (!best) return `<p class="pr-empty">Aún sin récord. Registra tu mejor serie y empieza a escribir tu historia en este ejercicio.</p>`;
        return `
            <div class="pr-big">
                <span class="pr-num">${fmt(fromKg(best.w, u))}</span>
                <span class="pr-big-unit">${u}</span>
                <span class="pr-big-reps">× ${best.r}</span>
            </div>
            <p class="pr-sub">${best.r > 1 ? `≈ ${Math.round(fromKg(e1rm(best), u))} ${u} de 1RM estimado · ` : ''}${dateLabel(best.d)}</p>`;
    }

    function historyHTML(id) {
        const list = sorted(id).reverse().slice(0, 6), best = bestOf(id), u = store.unit;
        if (!list.length) return '';
        return `
            <p class="pr-hist-title">Historial</p>
            <ul class="pr-hist">
                ${list.map(e => `
                    <li class="${e === best ? 'is-best' : ''}">
                        <span class="pr-h-date">${dateLabel(e.d)}</span>
                        <span class="pr-h-val">${fmt(fromKg(e.w, u))} ${u} × ${e.r}</span>
                        ${e === best ? '<i class="fa-solid fa-trophy" aria-label="PR"></i>' : ''}
                        <button type="button" class="pr-h-del" data-del="${e.t}" aria-label="Eliminar registro"><i class="fa-solid fa-trash-can"></i></button>
                    </li>`).join('')}
            </ul>`;
    }

    function openSheet(id) {
        const ex = findEx(id);
        if (!ex) return;

        const opener = document.activeElement;
        const best0 = bestOf(id);
        const el = document.createElement('div');
        el.className = 'pr-overlay';
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-modal', 'true');
        el.setAttribute('aria-labelledby', 'pr-title');
        el.innerHTML = `
            <form class="pr-sheet" autocomplete="off">
                <div class="pr-head">
                    <span class="pr-crest"><i class="fa-solid fa-trophy"></i></span>
                    <div class="pr-head-text">
                        <p class="pr-eyebrow">Récord personal</p>
                        <h3 id="pr-title">${escapeHTML(ex.name)}</h3>
                    </div>
                    <button type="button" class="pr-close" data-close aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button>
                </div>

                <div class="pr-current" data-current>${currentHTML(id)}</div>

                <div class="pr-fields">
                    <label class="pr-field">
                        <span>Peso (<b data-unit-lbl>${store.unit}</b>)</span>
                        <input name="w" type="number" inputmode="decimal" step="any" min="0.1" required
                               placeholder="${best0 ? fmt(fromKg(best0.w, store.unit)) : '0'}">
                    </label>
                    <label class="pr-field">
                        <span>Repeticiones</span>
                        <input name="r" type="number" inputmode="numeric" step="1" min="1" max="30" value="1" required>
                    </label>
                </div>

                <div class="pr-row2">
                    <label class="pr-field pr-field-date">
                        <span>Fecha</span>
                        <input name="d" type="date" value="${today()}" max="${today()}" required>
                    </label>
                    <div class="pr-unit" role="group" aria-label="Unidad">
                        <button type="button" data-u="kg" aria-pressed="${store.unit === 'kg'}">kg</button>
                        <button type="button" data-u="lb" aria-pressed="${store.unit === 'lb'}">lb</button>
                    </div>
                </div>

                <p class="pr-preview" data-preview aria-live="polite"></p>
                <p class="pr-hint">1 repetición = tu máximo real. Con más reps estimamos tu 1RM (fórmula de Epley).</p>

                <div data-history>${historyHTML(id)}</div>

                <div class="pr-actions">
                    <button type="button" class="pr-btn-ghost" data-close>Cancelar</button>
                    <button type="submit" class="pr-btn-gold">Guardar</button>
                </div>
            </form>`;

        document.body.appendChild(el);
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const f = el.querySelector('form');
        const $p = sel => el.querySelector(sel);

        function close(restoreFocus = true) {
            document.body.style.overflow = prevOverflow;
            el.classList.add('is-closing');
            setTimeout(() => el.remove(), 200);
            if (restoreFocus && opener && opener.isConnected) opener.focus();
        }

        function updatePreview() {
            const p = $p('[data-preview]'), u = store.unit;
            const w = parseFloat(f.w.value), r = parseInt(f.r.value, 10);
            p.className = 'pr-preview';
            if (!(w > 0) || !(r >= 1)) { p.innerHTML = 'Ingresa peso y repeticiones'; return; }

            const cand = { w: toKg(w, u), r };
            const est = Math.round(fromKg(e1rm(cand), u));
            const best = bestOf(id);
            let tail;
            if (!best) tail = 'será tu primer PR';
            else if (e1rm(cand) > e1rm(best) + 1e-4) { tail = 'superaría tu PR'; p.classList.add('is-up'); }
            else tail = 'aún no supera tu PR';
            p.innerHTML = `1RM estimado <strong>${est} ${u}</strong> · ${tail}`;
        }

        function refreshPanels() {
            $p('[data-current]').innerHTML = currentHTML(id);
            $p('[data-history]').innerHTML = historyHTML(id);
            updatePreview();
        }

        f.addEventListener('input', updatePreview);

        // kg <-> lb: convierte lo que ya escribiste y actualiza todo
        el.querySelectorAll('.pr-unit button').forEach(btn => btn.addEventListener('click', () => {
            const next = btn.dataset.u, prev = store.unit;
            if (next === prev) return;
            const w = parseFloat(f.w.value);
            if (w > 0) f.w.value = fmt(fromKg(toKg(w, prev), next));
            store.unit = next;
            writeStore();
            el.querySelectorAll('.pr-unit button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.u === next)));
            $p('[data-unit-lbl]').textContent = next;
            const best = bestOf(id);
            f.w.placeholder = best ? fmt(fromKg(best.w, next)) : '0';
            refreshPanels();
            repaintRows();
        }));

        // Eliminar un registro del historial
        el.addEventListener('click', e => {
            const del = e.target.closest('[data-del]');
            if (del) {
                if (!confirm('¿Eliminar este registro?')) return;
                removeEntry(id, Number(del.dataset.del));
                refreshPanels();
                repaintRows();
                return;
            }
            if (e.target === el || e.target.closest('[data-close]')) close();
        });

        // Guardar
        f.addEventListener('submit', e => {
            e.preventDefault();
            const w = parseFloat(f.w.value), r = parseInt(f.r.value, 10), d = f.d.value || today();
            if (!(w > 0) || !(r >= 1)) return;

            const u = store.unit;
            const { entry, prev, isPR } = addEntry(id, w, r, d);
            close(false);

            const row = document.querySelector(`.pr-row[data-ex="${CSS.escape(id)}"]`);
            if (row) {
                paintRow(row);
                const pill = row.querySelector('.pr-pill');
                if (pill) {
                    pill.focus({ preventScroll: true });
                    if (isPR) {
                        pill.classList.add('is-new');
                        pill.addEventListener('animationend', ev => {
                            if (ev.target === pill) pill.classList.remove('is-new');
                        });
                    }
                }
            }

            if (!prev) {
                toast('<i class="fa-solid fa-trophy"></i><span>Primer récord registrado</span>', 'gold');
            } else if (isPR) {
                const gain = Math.round(fromKg(e1rm(entry) - e1rm(prev), u) * 10) / 10;
                toast(`<i class="fa-solid fa-trophy"></i><span><b>¡Nuevo PR!</b> +${fmt(gain)} ${u} en 1RM estimado</span>`, 'gold');
            } else {
                const b = bestOf(id);
                toast(`<i class="fa-solid fa-check"></i><span>Guardado. Tu PR sigue en ${fmt(fromKg(b.w, u))} ${u} × ${b.r}</span>`);
            }
        });

        // Teclado: Escape cierra, Tab se queda dentro de la hoja
        el.addEventListener('keydown', e => {
            if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
            if (e.key !== 'Tab') return;
            const items = [...el.querySelectorAll('button, input, [href]')].filter(n => !n.disabled && n.offsetParent !== null);
            if (!items.length) return;
            const first = items[0], last = items[items.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        });

        updatePreview();
        f.w.focus();
    }

    // ============================= //
    // Hoja del peso de trabajo       //
    // ============================= //
    function workCurrentHTML(id) {
        const w = workOf(id), best = bestOf(id), u = store.unit;
        if (!w) return `<p class="pr-empty">Anota el peso con el que haces tus series normales, para no tener que recordarlo.</p>`;
        const pct = best ? Math.round((w.w / e1rm(best)) * 100) : 0;
        return `
            <div class="pr-big">
                <span class="pr-num">${fmt(fromKg(w.w, u))}</span>
                <span class="pr-big-unit">${u}</span>
            </div>
            <p class="pr-sub">${best ? `≈ ${pct}% de tu 1RM · ` : ''}actualizado ${dateLabel(w.d)}</p>`;
    }

    function openWorkSheet(id) {
        const ex = findEx(id);
        if (!ex) return;

        const opener = document.activeElement;
        const w0 = workOf(id);
        const el = document.createElement('div');
        el.className = 'pr-overlay';
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-modal', 'true');
        el.setAttribute('aria-labelledby', 'pr-title');
        el.innerHTML = `
            <form class="pr-sheet is-work" autocomplete="off">
                <div class="pr-head">
                    <span class="pr-crest"><i class="fa-solid fa-dumbbell"></i></span>
                    <div class="pr-head-text">
                        <p class="pr-eyebrow">Peso de trabajo</p>
                        <h3 id="pr-title">${escapeHTML(ex.name)}</h3>
                    </div>
                    <button type="button" class="pr-close" data-close aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button>
                </div>

                <div class="pr-current" data-current>${workCurrentHTML(id)}</div>

                <div class="pr-row2">
                    <label class="pr-field pr-field-date">
                        <span>Peso (<b data-unit-lbl>${store.unit}</b>)</span>
                        <input name="w" type="number" inputmode="decimal" step="any" min="0.1" required
                               placeholder="${w0 ? fmt(fromKg(w0.w, store.unit)) : '0'}">
                    </label>
                    <div class="pr-unit" role="group" aria-label="Unidad">
                        <button type="button" data-u="kg" aria-pressed="${store.unit === 'kg'}">kg</button>
                        <button type="button" data-u="lb" aria-pressed="${store.unit === 'lb'}">lb</button>
                    </div>
                </div>
                <p class="pr-hint">El peso con el que haces tus series normales. Actualízalo cuando subas.</p>

                <div class="pr-actions">
                    ${w0 ? '<button type="button" class="pr-btn-ghost pr-btn-danger" data-clear>Quitar</button><span class="pr-spacer"></span>' : ''}
                    <button type="button" class="pr-btn-ghost" data-close>Cancelar</button>
                    <button type="submit" class="pr-btn-gold">Guardar</button>
                </div>
            </form>`;

        document.body.appendChild(el);
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const f = el.querySelector('form');

        function close(restoreFocus = true) {
            document.body.style.overflow = prevOverflow;
            el.classList.add('is-closing');
            setTimeout(() => el.remove(), 200);
            if (restoreFocus && opener && opener.isConnected) opener.focus();
        }

        function afterChange(msg) {
            close(false);
            const row = document.querySelector(`.pr-row[data-ex="${CSS.escape(id)}"]`);
            if (row) { paintRow(row); row.querySelector('.pr-work')?.focus({ preventScroll: true }); }
            toast(msg);
        }

        el.querySelectorAll('.pr-unit button').forEach(btn => btn.addEventListener('click', () => {
            const next = btn.dataset.u, prev = store.unit;
            if (next === prev) return;
            const w = parseFloat(f.w.value);
            if (w > 0) f.w.value = fmt(fromKg(toKg(w, prev), next));
            store.unit = next;
            writeStore();
            el.querySelectorAll('.pr-unit button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.u === next)));
            el.querySelector('[data-unit-lbl]').textContent = next;
            const cur = workOf(id);
            f.w.placeholder = cur ? fmt(fromKg(cur.w, next)) : '0';
            el.querySelector('[data-current]').innerHTML = workCurrentHTML(id);
            repaintRows();
        }));

        el.addEventListener('click', e => {
            if (e.target.closest('[data-clear]')) {
                if (!confirm('¿Quitar el peso de trabajo de este ejercicio?')) return;
                setWork(id, 0);
                afterChange('<i class="fa-solid fa-check"></i><span>Peso de trabajo eliminado</span>');
                return;
            }
            if (e.target === el || e.target.closest('[data-close]')) close();
        });

        f.addEventListener('submit', e => {
            e.preventDefault();
            const w = parseFloat(f.w.value);
            if (!(w > 0)) return;
            const u = store.unit, prev = workOf(id);
            setWork(id, toKg(w, u));
            const up = prev && toKg(w, u) > prev.w + 1e-4;
            afterChange(`<i class="fa-solid fa-dumbbell"></i><span>${up ? '<b>Subiste el peso</b> · ' : ''}Peso de trabajo: ${fmt(w)} ${u}</span>`);
        });

        el.addEventListener('keydown', e => {
            if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
            if (e.key !== 'Tab') return;
            const items = [...el.querySelectorAll('button, input')].filter(n => !n.disabled && n.offsetParent !== null);
            if (!items.length) return;
            const first = items[0], last = items[items.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        });

        f.w.focus();
    }

    // ============================= //
    // Enganches con script/editor.js //
    // ============================= //
    const _renderTab = renderTab;
    renderTab = function (i) { _renderTab(i); decorate(i); };

    // Al eliminar o reemplazar una rutina, sus PR se van con ella
    const _drop = dropRoutineExtras;
    dropRoutineExtras = function (id) {
        _drop(id);
        delete store.log[id]; delete store.work[id];
        try { localStorage.setItem(PR_KEY, JSON.stringify(store)); } catch (e) { /* noop */ }
    };

    // Los PR viajan en el respaldo (Drive / Exportar / Importar)
    const _snap = snap;
    snap = function () { return Object.assign(_snap(), { pr: store }); };

    const _applySnap = applySnap;
    applySnap = function (s) {
        if (s && s.pr && s.pr.log) {
            try { localStorage.setItem(PR_KEY, JSON.stringify(s.pr)); } catch (e) { /* noop */ }
            store = readStore();
        }
        _applySnap(s);
    };

    // renderTab ya se ejecutó una vez antes de cargar este archivo: vuelve a pintar el día activo
    if (document.getElementById('workout-container')?.children.length) renderTab(currentTab);
})();