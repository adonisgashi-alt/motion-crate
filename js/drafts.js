// Saved drafts, kept in this browser. "list" holds what the Drafts window shows; "work" holds the
// settings and the files that were added, so listing and renaming never touch large files.
const $ = id => document.getElementById(id);
let opened;
const db = () => opened ||= new Promise((ok, no) => {
  const q = indexedDB.open('motioncrate', 1);
  q.onupgradeneeded = () => { q.result.createObjectStore('list', { keyPath: 'id' }); q.result.createObjectStore('work', { keyPath: 'id' }); };
  q.onsuccess = () => { q.result.onversionchange = q.result.onclose = () => { q.result.close(); opened = null; }; ok(q.result); };
  q.onerror = () => no(q.error);
}).catch(e => { opened = null; throw e; });
// Runs one all-or-nothing step on both stores. It only counts as done once the browser has really stored it.
async function run(mode, step) {
  const t = (await db()).transaction(['list', 'work'], mode), out = {}; step(t.objectStore('list'), t.objectStore('work'), out);
  return new Promise((ok, no) => { t.oncomplete = () => ok(out.value); t.onerror = t.onabort = () => no(t.error || new Error('not stored')); });
}
const all = () => run('readonly', (list, _, out) => list.getAll().onsuccess = e => out.value = e.target.result.sort((a, b) => b.when - a.when));
const read = id => run('readonly', (_, work, out) => work.get(id).onsuccess = e => out.value = e.target.result);
const erase = id => run('readwrite', (list, work) => { list.delete(id); work.delete(id); });
// Names are written while typing. Only the latest one matters, so a slow computer never falls behind by a queue of letters.
const names = new Map(); let naming = null;
const rename = (id, name) => { names.set(id, name); return naming ||= (async () => { while (names.size) { const l = [...names]; names.clear(); await run('readwrite', list => l.forEach(([k, name]) => list.get(k).onsuccess = e => e.target.result && list.put({ ...e.target.result, name }))); } })().finally(() => naming = null); };
const named = () => naming?.catch(() => {});
// With an id that draft is replaced and keeps its name. Without one, a new draft gets the next free number.
const write = (id, thumb, work) => run('readwrite', (list, works, out) => list.getAll().onsuccess = e => {
  const had = e.target.result, was = had.find(d => d.id === id); let n = 1; while (had.some(d => d.name === `Draft ${n}`)) n++;
  const d = out.value = { id: was?.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 8), name: was?.name || `Draft ${n}`, when: Date.now(), thumb }; list.put(d); works.put({ ...work, id: d.id });
});
const why = e => e?.name === 'QuotaExceededError' ? "There's no room left for this draft. Delete one you don't need and try again." : "Couldn't save the draft. This browser may be blocking storage, as private windows do.";
const make = (tag, set) => Object.assign(document.createElement(tag), set);

// capture() gives { thumb, work }. open(work, draft) puts a draft on show. current(id) reads, or with an id sets, the draft being worked on. forget(id) runs after a delete.
export function drafts({ capture, open, current, forget, say }) {
  let working = false; const box = $('drafts'), note = s => { $('draftNote').textContent = s; };
  async function save(id) {
    if (working) return null; working = true; buttons();
    const from = current();
    try { const { thumb, work } = await capture(), d = (await named(), await write(id, thumb, work)); 
      // Undo may have gone back to other work while this was being stored. That work isn't this draft.
      if (current() === from) current(d.id); navigator.storage?.persist?.().catch(() => {}); return d; }
    finally { working = false; buttons(); }
  }
  function buttons() { const on = !!current(); $('draftNew').hidden = !on; $('draftSave').textContent = on ? 'Save' : 'Save draft'; $('draftNew').disabled = $('draftSave').disabled = working; }
  function card(d) {
    const li = make('li', { className: 'draft' }), go = make('button', { type: 'button', className: 'open' }), x = make('button', { type: 'button', className: 'del' }), name = make('input', { value: d.name, maxLength: 60, autocomplete: 'off', spellcheck: false }), when = make('small');
    li.dataset.id = d.id; const on = d.id === current(); if (on) li.setAttribute('aria-current', 'true');
    const label = () => { go.setAttribute('aria-label', `Open ${d.name}`); x.setAttribute('aria-label', `Delete ${d.name}`); }; label(); name.setAttribute('aria-label', 'Draft name');
    go.append(make('img', { src: d.thumb, alt: '' })); x.append(make('b', { textContent: '×' })); when.textContent = on ? 'Open now' : new Date(d.when).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    go.onclick = async () => {
      if (working) return; working = true; buttons(); li.setAttribute('aria-busy', 'true'); note('');
      try { const work = await read(d.id); if (!work) throw new Error('gone'); await open(work, d); box.close(); say(`${d.name} is open. Undo brings back what you had.`); }
      catch (e) { console.warn(e); note(`Couldn't open ${d.name}. What you were working on is unchanged.`); }
      working = false; li.removeAttribute('aria-busy'); buttons();
    };
    name.oninput = () => { const s = name.value.trim(); if (s) { d.name = s; label(); rename(d.id, s).catch(() => note("Couldn't save the new name.")); } };
    name.onblur = () => name.value = d.name; name.onkeydown = e => { if (e.key === 'Enter') name.blur(); };
    x.onclick = () => {
      const ask = make('div', { className: 'ask' }), yes = make('button', { type: 'button', textContent: 'Delete', className: 'yes' }), no = make('button', { type: 'button', textContent: 'Keep' });
      no.onclick = () => { ask.remove(); go.hidden = x.hidden = false; x.focus(); };
      yes.onclick = async () => { if (working) return; try { await erase(d.id); forget(d.id); await list(); $('draftClose').focus(); } catch { note("Couldn't delete that draft."); } };
      ask.append(yes, no); go.hidden = x.hidden = true; li.prepend(ask); no.focus();
    };
    li.append(go, x, name, when); return li;
  }
  async function list() {
    buttons(); let l = []; await named(); try { l = await all(); note(l.length ? 'Kept in this browser, on this device.' : 'Save what you are making, with the files you added, and come back to it later. Drafts stay in this browser, on this device.'); } catch { note("This browser isn't letting the page store drafts. Private windows often block it."); }
    $('draftList').hidden = !l.length; $('draftList').replaceChildren(...l.map(card));
  }
  async function press(id) {
    try { const d = await save(id); if (!d) return; await list(); note(id ? `${d.name} is saved.` : 'Saved. Give it a name if you like.'); if (!id) { const i = $('draftList').querySelector(`[data-id="${d.id}"] input`); i.focus(); i.select(); } $('draftList').scrollTop = 0; }
    catch (e) { console.warn(e); note(why(e)); }
  }
  $('draftSave').onclick = () => press(current()); $('draftNew').onclick = () => press(null); $('draftClose').onclick = () => box.close();
  box.addEventListener('close', () => $('draftList').replaceChildren());
  return {
    show() { box.showModal(); note(''); list(); },
    // The keyboard shortcut saves without opening the window.
    async quick() { try { const d = await save(current()); if (d) say(`${d.name} is saved.`); } catch (e) { console.warn(e); say(why(e)); } },
  };
}
