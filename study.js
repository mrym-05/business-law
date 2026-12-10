// Study content lives in JSON; progress lives in localStorage.
const studyRoot = $('study');
let studyProgress = load('topic-progress', {}), currentChapter = null, mode = 'learn';
const originalPage = page;
page = function (name) {
    originalPage(name);
    studyRoot.hidden = name !== 'Study chapters';
    if (name === 'Study chapters') { $('other').hidden = true; library(); }
};
function element(tag, text, cls) { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }
function action(text, fn) { const b = element('button', text); b.type = 'button'; b.onclick = fn; return b; }
function library() {
    currentChapter = null; studyRoot.replaceChildren(element('h3', 'One chapter at a time ♡'), element('p', '2025–2026 workbook edition · 2027 syllabus not yet verified.'));
    const grid = element('div', '', 'study-grid');
    chapters.forEach((title, i) => { const card = element('article'); card.append(element('small', `CHAPTER ${String(i + 1).padStart(2, '0')}`), element('h3', title)); if (i === 0) { const n = Object.keys(studyProgress).filter(k => k.startsWith('1.') && studyProgress[k].complete).length; card.append(element('p', `${n}/7 topics completed`), action('Open chapter', () => openChapter(1))); } else { card.append(element('p', 'Notes awaiting preparation')); } grid.append(card); }); studyRoot.append(grid);
}
async function openChapter(id) {
    studyRoot.replaceChildren(element('p', 'Loading chapter…'));
    try { const response = await fetch(`./data/chapters/chapter-${String(id).padStart(2, '0')}.json`); if (!response.ok) throw Error('Chapter unavailable'); currentChapter = await response.json(); if (!studyRoot.hidden) renderTopic(0); } catch (e) { studyRoot.replaceChildren(element('p', 'Could not load notes. Open the website through Live Server, not by double-clicking the HTML file.'), action('Back to library', library)); }
}
function renderTopic(index) {
    const t = currentChapter.topics[index], state = studyProgress[t.id] || {}; studyRoot.replaceChildren();
    const top = element('article'); top.append(action('← Chapter library', library), element('small', `CHAPTER 01 · TOPIC ${index + 1} OF ${currentChapter.topics.length}`), element('h3', t.title), element('p', `ICAEW workbook pp. ${t.pages} · 2025–2026 edition`));
    const modes = element('div', '', 'study-actions');[['learn', 'Learn'], ['quick', 'Quick revision'], ['recall', 'Active recall']].forEach(([v, label]) => { const b = action(label, () => { mode = v; renderTopic(index) }); b.setAttribute('aria-pressed', String(mode === v)); modes.append(b) }); top.append(modes);
    const selector = element('select'); selector.setAttribute('aria-label', 'Choose topic'); currentChapter.topics.forEach((x, i) => { const o = element('option', `${studyProgress[x.id]?.complete ? '✓ ' : ''}${x.title}`); o.value = i; selector.append(o) }); selector.value = index; selector.onchange = () => renderTopic(Number(selector.value)); top.append(selector); studyRoot.append(top);
    if (mode !== 'recall') {
        const notes = element('article'); notes.append(element('h3', mode === 'learn' ? 'Learning notes' : 'Key points')); t.notes.forEach(n => { if (mode === 'learn') { const d = element('details'); d.append(element('summary', n.title), element('p', n.detail)); notes.append(d) } else { notes.append(element('h4', n.title), element('p', n.quick)) } }); studyRoot.append(notes);
        if (t.table) { const a = element('article'), table = element('table', '', 'study-table'); t.table.forEach((r, i) => { const tr = element('tr'); r.forEach(c => tr.append(element(i === 0 ? 'th' : 'td', c))); table.append(tr) }); a.append(element('h3', 'Compare'), table); studyRoot.append(a) }
        const trap = element('article', '', 'exam-trap'); trap.append(element('h3', 'Exam trap'), element('p', t.trap)); studyRoot.append(trap); if (mode === 'learn') { const ex = element('article'); ex.append(element('h3', 'Scenario example'), element('p', t.example)); studyRoot.append(ex) }
    }
    const recall = element('article'); recall.append(element('h3', 'Test yourself')); t.recall.forEach(q => { const d = element('details'); d.append(element('summary', q.question), element('p', q.answer)); recall.append(d) }); studyRoot.append(recall);
    const end = element('article'); end.append(element('h3', 'How confident are you?')); const buttons = element('div', '', 'study-actions');['Revisit', 'Getting there', 'Confident'].forEach(c => { const b = action(c, () => { studyProgress[t.id] = { ...state, confidence: c }; save('topic-progress', studyProgress); renderTopic(index) }); b.setAttribute('aria-pressed', String(state.confidence === c)); buttons.append(b) }); end.append(buttons); const label = element('label', ' Mark topic complete'); const check = element('input'); check.type = 'checkbox'; check.checked = !!state.complete; check.onchange = () => { studyProgress[t.id] = { ...state, complete: check.checked }; save('topic-progress', studyProgress); const all = currentChapter.topics.every(x => studyProgress[x.id]?.complete); done = done.filter(x => x !== 0); if (all) done.push(0); save('chapters', done); renderChapters(); if (check.checked) celebrate(check); renderTopic(index) }; label.prepend(check); end.append(label); const nav = element('div', '', 'study-actions'); if (index > 0) nav.append(action('← Previous topic', () => renderTopic(index - 1))); if (index < currentChapter.topics.length - 1) nav.append(action('Next topic →', () => renderTopic(index + 1))); else nav.append(action('Finish / library', library)); end.append(nav); studyRoot.append(end);
}
