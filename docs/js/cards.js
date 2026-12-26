// The cards: a Fjalor word (with its verb, noun or adjective table), a Gramatikë entry, a blog post.

import { TAXONOMY } from '../taxonomy.js';
import { SHARED } from '../shared.js';
import { LABEL } from './labels.js';
import { asList, CASES, comboKey, COMBOS, day, ENTRIES, personsOf, titleOf, wordTitle } from './data.js';
import { esc, fmt, mentionsOf, slug, stdLine } from './format.js';
import { blocks, cell, listHtml, MISS, playSm, tenseTable, verbClips, wrapTable } from './tables.js';

// date and place
const when = (e) => `<span class="meta">${day(e.date)}${e.place ? ', ' + esc(e.place) : ''}</span>`;
// The small buttons on a card. ruaj: the card as a picture; shpërndaj: the phone's share sheet where there is
// one, otherwise copy the link.
const saveBtn = (name) => `<button type="button" class="share" data-save="${esc(name)}">ruaj</button>`;
const linkBtn = (hash, title) => `<button type="button" class="share" data-share="${esc(hash)}" data-title="${esc(title || 'Shqipollog')}">shpërndaj</button>`;
export const shareBtn = (hash, title) => `<p class="share-row">${saveBtn(hash)}${linkBtn(hash, title)}</p>`;
export const caption = (t) => (t && t.length ? `<div class="caption">${t.map((x) => `<p>${fmt(x)}</p>`).join('')}</div>` : '');

// A verb's forms for one tense + mood (or for the pair it shares its forms with, TAXONOMY.sameForms)
export const formsFor = (w, asked) => {
    const link = TAXONOMY.sameForms[comboKey(asked)];
    const c = link ? { tense: link.split('|')[0], mood: link.split('|')[1] } : asked;
    return (w.conjugation || []).find((tenseMood) => tenseMood.tense === c.tense && tenseMood.mood === c.mood) || null;
};
// the mood picked on a verb's page, and that verb's id; the mood stays for the next verbs that have it
export const picked = { mood: null, id: null };
// Not used for these verbs: true only if it is unused for every one of them (checked per verb, see shared.js).
const unused = (c, words) => (words.length ? words : [null]).every((w) => SHARED.unusedFor(w, comboKey(c)));

// How a tense is built (shared.js), or which pair it shares its forms with.
export const missMsg = (c, words = []) => `<p class="miss-all">${c && unused(c, words) ? 'Nuk përdoret.' : 'Ende mungojn.'}</p>`;
// A row of chips. items: { label, attrs (data-* string), pressed, empty }; big = the page-level mood/case row.
export const chipRow = (items, { big = false, label = '' } = {}) => {
    const chip = (x) => `<button type="button" ${x.attrs} aria-pressed="${!!x.pressed}"${x.empty ? ' class="empty"' : ''}>${esc(x.label)}</button>`;
    const aria = label ? ` aria-label="${esc(label)}"` : '';
    return `<div class="chips${big ? ' big' : ''}" role="group"${aria}>${items.map(chip).join('')}</div>`;
};
export const ruleLine = (tense, mood) => {
    const rule = SHARED.ruleOf(tense, mood);
    return SHARED.linkText(tense, mood) || (rule ? 'formimi: ' + SHARED.ruleText(rule) : '');
};

const INDEFINITE = Object.fromEntries(TAXONOMY.tenses.map((k) => [k.id, k.indefinite || k.label]));
const MOODS = [...new Set(SHARED.COMBOS.map((c) => c.mood))];
// one tense of a verb: its name (a link to its Gramatikë page), its table and notes
const tenseSection = (e, c) => {
    const grammar = ENTRIES.find((x) => x.type === 'gramatike' && x.tense === c.tense && x.mood === c.mood);
    const href = grammar ? grammar.id : slug(LABEL[c.tense]);
    const notes = e.words.flatMap((w) => (formsFor(w, c) || {}).footnotes || []).map((n) => `<p class="note">${fmt(n)}</p>`);
    const verbs = e.words.map((w) => {
        const forms = formsFor(w, c) || {};
        return { word: e.words.length > 1 ? w.word : '', forms, variants: forms.variants, audios: verbClips(w) };
    });
    return `<section class="tense" data-word="${esc(wordTitle(e))}" data-mood="${esc(c.mood)}">
        <div class="tense-head">
            <h4><a href="#${href}" data-grammar="${esc(c.tense)}">${esc(INDEFINITE[c.tense])}</a></h4>
            ${saveBtn(slug(`${e.id} ${INDEFINITE[c.tense]} ${c.mood}`))}
        </div>
        <div class="tense-body">${tenseTable(verbs, personsOf(c.mood))}${notes.join('')}</div>
    </section>`;
};
// a verb's moods, and every tense of the picked one; tenses without forms are only named
const verbSection = (e) => {
    const has = (c) => e.words.some((w) => formsFor(w, c));
    const hasMood = (mood) => COMBOS.some((c) => c.mood === mood && has(c));
    const keep = picked.mood && (picked.id === e.id || hasMood(picked.mood));
    const current = keep ? picked.mood : MOODS.find(hasMood) || MOODS[0];
    const chip = (mood) => ({ label: mood, attrs: `data-mood-pick="${esc(mood)}"`, pressed: mood === current, empty: !hasMood(mood) });
    const tenses = COMBOS.filter((c) => c.mood === current);
    const without = tenses.filter((c) => !has(c));
    const named = (label, list) => (list.length
        ? `<p class="miss-key">${label}: ${list.map((c) => esc(INDEFINITE[c.tense])).join(', ')}</p>`
        : '');
    return `${chipRow(MOODS.map(chip), { big: true, label: 'Mënyra' })}
        <div class="tenses">${tenses.filter(has).map((c) => tenseSection(e, c)).join('')}</div>
        ${named('Nuk përdoret', without.filter((c) => unused(c, e.words)))}
        ${named('Ende mungojn', without.filter((c) => !unused(c, e.words)))}`;
};
const participles = (e) => {
    const withPlay = (w) => asList(w.participle).map((p) => fmt(p) + playSm(verbClips(w), p));
    const all = (e.sub === 'folje' ? e.words || [] : []).flatMap(withPlay).join(' / ');
    if (!all) return '';
    return `<p class="std">pjesore: ${all}</p>`;
};

const nounSection = (e) => {
    // typed boxes, else forms derived on the fly (SHARED.nounDerived); nothing derived is stored
    const der = SHARED.nounDerived(e);
    const cols = SHARED.NOUN_COLS;
    const val = (n, d, k) => (SHARED.nounCell(e, der, n, d, k) || {}).v || MISS;
    const hasAny = cols.some(([n, d]) => CASES.some(([k]) => SHARED.nounCell(e, der, n, d, k)));
    if (!hasAny) return `<div class="sect"><p class="sect-label">Lakimi</p>${missMsg()}</div>`;
    // one table for each number: side by side, or shumës under njëjës on a phone (site.css)
    const numberTable = ([number, title]) => {
        const own = cols.filter(([n]) => n === number);
        const subHead = ([, d]) => `<th class="sub">${d === 'shquar' ? 'e shquar' : 'e pashquar'}</th>`;
        const head = `<thead><tr><th></th><th colspan="2">${title}</th></tr><tr><th></th>${own.map(subHead).join('')}</tr></thead>`;
        const row = ([k, label]) => {
            const cells = own.map(([n, d]) => `<td>${cell(val(n, d, k), e.audios)}</td>`).join('');
            return `<tr><th class="p" scope="row">${label}</th>${cells}</tr>`;
        };
        return `<table class="conj">${head}<tbody>${CASES.map(row).join('')}</tbody></table>`;
    };
    const tables = [['njejes', 'njëjës'], ['shumes', 'shumës']].map(numberTable).join('');
    return `<div class="sect"><p class="sect-label">Lakimi</p>${wrapTable(`<div class="numbers">${tables}</div>`)}</div>`;
};

const adjSection = (e) => {
    const cols = [];
    (e.words || []).forEach((w) => {
        const head = SHARED.adjHead(w);
        cols.push({ head: fmt(head || '') + playSm(w.audios, head), w, owner: w, au: w.audios, first: true });
        (w.variants || []).forEach((v) => {
            const variantHead = SHARED.adjHead(v, w);
            const headHtml = `<span class="var">variant</span> ${fmt(variantHead || '')}${playSm(w.audios, variantHead)}`;
            cols.push({ head: headHtml, w: v, owner: w, au: w.audios, first: true });
        });
    });
    const sep = (i) => (i ? ' class="gs"' : '');
    const wordHead = (c, i) => `<th colspan="2"${sep(i)}>${c.head}</th>`;
    const numberHead = (c, i) => `<th class="sub${i ? ' gs' : ''}">njëjës</th><th class="sub">shumës</th>`;
    const head = `<thead><tr><th></th>${cols.map(wordHead).join('')}</tr><tr><th></th>${cols.map(numberHead).join('')}</tr></thead>`;
    const row = ([g, label]) => {
        const cells = cols.map((c, i) => {
            const singular = cell(SHARED.adjForm(c.w, 'njejes', g, c.owner) || MISS, c.au);
            const plural = cell(SHARED.adjForm(c.w, 'shumes', g, c.owner) || MISS, c.au);
            return `<td${sep(i)}>${singular}</td><td>${plural}</td>`;
        }).join('');
        return `<tr><th class="p" scope="row">${label}</th>${cells}</tr>`;
    };
    const rows = [['m', 'mashkullore'], ['f', 'femërore']].map(row).join('');
    return `<div class="sect">${wrapTable(`<table class="conj">${head}<tbody>${rows}</tbody></table>`)}</div>`;
};

// the small line under a headword: "folje", "emër, gjinia femërore", "ndajfolje kohe"…
export const posOf = (e) => {
    if (e.pos) return e.pos;
    if (e.sub === 'ndajfolje' && e.adverbKinds && e.adverbKinds.length) return 'ndajfolje ' + SHARED.adverbKindsText(e);
    const noun = `emër${e.gender ? ', gjinia ' + e.gender : ''}`;
    return { folje: 'folje', emra: noun, mbiemra: 'mbiemër', ndajfolje: 'ndajfolje' }[e.sub];
};
const defOf = (e) => e.def || (((e.declension || {}).njejes || {}).shquar || {}).emerore;
const multiStd = (e) => {
    if (!e.words || e.words.length !== 1) return null;
    return e.sub === 'mbiemra' ? SHARED.adjStd(e.words[0]) : e.words[0].std;
};
// the standard word, wherever the entry keeps it
export const stdOf = (e) => e.std || multiStd(e);
// "std: them", each word a link to its page on fjalorthi.com; an article (i mirë) or a label (geg: nij) stays outside the link
const stdLinks = (e) => {
    const link = (before, word) => {
        const url = 'https://fjalorthi.com/' + encodeURIComponent(word.toLowerCase());
        return `${esc(before)}<a class="xref" href="${url}" target="_blank" rel="noopener" title="Shih te Fjalorthi">${esc(word)}</a>`;
    };
    const words = (stdOf(e) || '').split(/(\s*[/,]\s*)/);
    const all = words.map((t, i) => (i % 2 ? esc(t) : t.replace(/^([^:]*:\s*|i\s+)?(.+)$/, (match, before = '', word) => link(before, word)))).join('');
    return all && `<p class="std">std: ${all}</p>`;
};

// ▶ for each recording: the entry's own (emra, ndajfolje) or each word's (folje, mbiemra)
const playBtn = (x) => {
    const label = `Dëgjo${x.word ? ': ' + esc(x.word) : ''}`;
    return `<button type="button" class="play" data-audio="${esc(x.audio)}" aria-label="${label}" title="${label}">▶</button>`;
};
export const playBtns = (e, most = Infinity) => [e, ...(e.words || [])].filter((x) => x.audio).slice(0, most).map(playBtn).join('');
const paragraphs = (list) => list.map((t) => `<p>${fmt(t)}</p>`).join('');
const variantsSection = (e) => {
    const note = e.variantsNote ? ` <span class="sect-note">${fmt(e.variantsNote)}</span>` : '';
    return `<div class="sect"><p class="sect-label">variacion${note}</p>${listHtml(e.variants, e.audios)}</div>`;
};
const formsSection = (e) => {
    if (e.sub === 'folje') return verbSection(e);
    if (e.sub === 'emra') return nounSection(e);
    if (e.sub === 'mbiemra') return adjSection(e);
    return '';
};
const etymologySection = (e) => {
    const text = `<div class="forms">${paragraphs(e.etymology)}</div>`;
    return `<div class="sect"><p class="sect-label">etimologjia</p>${text}</div>`;
};
const headword = (e) => {
    const def = defOf(e) ? `<span class="def">${fmt(defOf(e))}</span>` : '';
    return `<h3><a href="#${e.id}">${fmt(wordTitle(e))}</a>${def}${playBtns(e)}</h3>`;
};
const mentions = (e) => {
    const links = mentionsOf(e).map((x) => `<a class="xref" href="#${x.id}">${fmt(titleOf(x))}</a>`);
    return links.length ? `<p class="std">përmendet te: ${links.join(', ')}</p>` : '';
};
export const wordCard = (e) => `
    <article class="entry word-page" id="${e.id}">
        <div class="title-row">
            ${headword(e)}
            ${when(e)}
            <p class="share-row">${e.sub === 'folje' ? '' : saveBtn(e.id)}${linkBtn(e.id, wordTitle(e))}</p>
        </div>
        <div class="facts">
            ${posOf(e) ? `<p class="pos">${fmt(posOf(e))}</p>` : ''}
            ${stdLinks(e)}
            ${participles(e)}
            ${e.pronunciation ? `<p class="std">shqiptime kryesore: ${fmt(e.pronunciation)}</p>` : ''}
        </div>
        ${e.meaning ? `<div class="forms">${paragraphs(e.meaning)}</div>` : ''}
        ${e.variants ? variantsSection(e) : ''}
        ${formsSection(e)}
        ${e.examples ? `<ul class="examples">${e.examples.map((t) => `<li>${fmt(t)}</li>`).join('')}</ul>` : ''}
        ${e.etymology ? etymologySection(e) : ''}
        ${(e.footnotes || []).map((n) => `<p class="note">${fmt(n)}</p>`).join('')}
        ${caption(e.text)}
        ${mentions(e)}
    </article>`;

const gramTitle = (e) => `<h3><a href="#${e.id}">${fmt(LABEL[e.item])}</a>${e.v ? `<span class="def">${fmt(e.v)}</span>` : ''}</h3>`;
export const gramShare = (e) => shareBtn(e.id, `${LABEL[e.item]}${e.v ? ', ' + e.v : ''}`);
export const gramCard = (e, withTitle) => `
    <article class="entry" id="${e.id}">
        ${withTitle ? `<div class="title-row">${gramTitle(e)}${gramShare(e)}</div>` : ''}
        ${stdLine(e.std)}
        ${blocks(e.forms)}
        ${caption(e.text)}
    </article>`;

const videoClip = (e) => `<video class="clip" controls preload="none" playsinline poster="${e.video}.jpg" src="${e.video}.mp4"></video>`;
export const blogPost = (e) => `
    <article class="post" id="${e.id}">
        <div class="head"><span class="tag ${e.cat}">${LABEL[e.cat]}</span>${when(e)}${shareBtn(e.id, e.title)}</div>
        <h2><a href="#${e.id}">${fmt(e.title)}</a></h2>
        ${e.sub ? `<p class="sub">${fmt(e.sub)}</p>` : ''}
        ${stdLine(e.std)}
        ${e.video ? videoClip(e) : ''}
        ${blocks(e.body, 'body')}
    </article>`;
