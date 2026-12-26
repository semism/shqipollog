// The page around the cards: tabs, the menu on the left (Gramatikë items, Fjalor and Blog groups), sorting, pages,
// the list for the current tab and search, and a Fjalor word's page. The wire…() functions hook up the controls.

import { TAXONOMY } from '../taxonomy.js';
import { ITEMS, LABEL, TABS, variantRank } from './labels.js';
import { byId, ENTRIES, matches, wordsOf, wordTitle } from './data.js';
import { esc, fmt, slug } from './format.js';
import { blogPost, chipRow, gramCard, gramShare, picked, wordCard } from './cards.js';
import { byAlphabet, fit, wordList } from './word-list.js';
import { GERUND, NON_FINITE, nonFiniteView, PARTICIPLE, TENSE_IDS, tensePage } from './tense-pages.js';

// open: the id of the Fjalor word whose page is shown; null shows the list
export const state = { tab: 'fjalor', open: null, item: ITEMS[0].id, v: {}, fjalor: 'all', blog: 'all', by: 'alpha', dir: 'asc' };
const tabsEl = document.getElementById('tabs');
const panel = document.getElementById('panel');
export const view = document.getElementById('view');
const empty = document.getElementById('empty');
export const search = document.getElementById('q');

const words = () => wordsOf(search.value);
const TYPE_OF_TAB = { gramatike: 'gramatike', fjalor: 'fjale', blog: 'blog' };
export const TAB_OF_TYPE = { gramatike: 'gramatike', fjale: 'fjalor', blog: 'blog' };

// the tabs; while searching, each shows how many of its entries match
const renderTabs = () => {
    const w = words();
    state.searching = w.length > 0;
    const tab = (t) => {
        const n = w.length ? ENTRIES.filter((e) => e.type === TYPE_OF_TAB[t.id] && matches(e, w)).length : null;
        const count = n === null ? '' : `<span class="n">${n}</span>`;
        return `<button type="button" role="tab" data-tab="${t.id}" aria-selected="${t.id === state.tab}">${t.label}${count}</button>`;
    };
    tabsEl.innerHTML = TABS.map(tab).join('');
};

const option = (value, label, selected) => `<option value="${value}"${selected ? ' selected' : ''}>${label}</option>`;

// The menu: a list on the left. On a narrow screen a short one is a row of chips and a long one is a dropdown
// (site.css shows the right one).
// sections: { label (may be missing), items: { id, label, n (a count, may be missing) } }; kind: the state key a pick sets.
const menu = (sections, kind, short) => {
    const button = (x) => {
        const count = x.n === undefined ? '' : `<span class="n">${x.n}</span>`;
        const none = x.n === 0 ? ' class="none"' : '';
        return `<button type="button" data-pick="${kind}" data-value="${x.id}"${none}>${x.label}${count}</button>`;
    };
    const list = sections.map((g) => (g.label ? `<p>${g.label}</p>` : '') + g.items.map(button).join('')).join('');
    const name = TABS.find((t) => t.id === state.tab).label;
    const nav = `<nav class="menu${short ? ' short' : ''}" aria-label="${name}">${list}</nav>`;
    if (short) return nav;
    const optgroup = (g) => `<optgroup label="${g.label}">${g.items.map((x) => option(x.id, x.label)).join('')}</optgroup>`;
    const options = '<option value="" hidden>…</option>' + sections.map(optgroup).join('');
    return `${nav}<select class="menu-select" data-pick="${kind}" aria-label="${name}">${options}</select>`;
};
// "Kit" and the groups, each with its count; while searching, the count of its matches
const groupMenu = (groups, kind, field, all) => {
    const w = words();
    const found = all.filter((e) => matches(e, w));
    const counted = groups.map((g) => ({ ...g, n: found.filter((e) => e[field] === g.id).length }));
    return menu([{ items: [{ id: 'all', label: 'Kit', n: found.length }, ...counted] }], kind, true);
};
// Marks the open item. A Gramatikë search covers every item, so none is marked then.
const markMenu = () => {
    const searchingGrammar = state.tab === 'gramatike' && words().length;
    const open = state.tab === 'gramatike' ? state.item : state[state.tab];
    const marked = searchingGrammar ? '' : open;
    panel.querySelectorAll('.menu button').forEach((b) => b.setAttribute('aria-current', b.dataset.value === marked));
    const select = panel.querySelector('.menu-select');
    if (select) select.value = marked;
};
const SORTS = [['alpha|asc', 'A–Zh'], ['alpha|desc', 'Zh–A'], ['date|desc', 'Ma t’rejat'], ['date|asc', 'Ma t’vjetrat']];
const sortPicker = () => {
    const options = SORTS.map(([value, label]) => option(value, label, value === `${state.by}|${state.dir}`)).join('');
    return `<label>Renditja <select data-pick="sort">${options}</select></label>`;
};
const renderPanel = () => {
    const ofType = (type) => ENTRIES.filter((e) => e.type === type);
    // Gramatikë has its own verb search: the general one shows there only when it holds a search from another tab
    search.hidden = state.tab === 'gramatike' && !words().length;
    if (state.tab === 'gramatike') {
        panel.innerHTML = menu(TAXONOMY.grammarMenu, 'item');
    } else if (state.tab === 'fjalor') {
        panel.innerHTML = groupMenu(TAXONOMY.dictionaryCategories, 'fjalor', 'sub', ofType('fjale')) + sortPicker();
    } else {
        panel.innerHTML = groupMenu(TAXONOMY.blog, 'blog', 'cat', ofType('blog'));
    }
    markMenu();
    // in a row of chips, bring the open one into sight
    const nav = panel.querySelector('.menu.short');
    const open = nav && nav.querySelector('[aria-current="true"]');
    if (open) nav.scrollLeft = open.offsetLeft - nav.offsetLeft - 40;
};

// The blog is split into pages. Changing the tab, group or search goes back to page 1;
// opening a link to an entry (pageTo) opens the page it is on.
const PAGE_SIZE = 10;
export let listKey = '';
const paged = (list, key) => {
    const size = PAGE_SIZE;
    if (state.restore && state.restore.list === key) {
        state.page = state.restore.page;
        state.pageTo = null;
    } else if (state.pageTo) {
        const i = list.findIndex((e) => e.id === state.pageTo);
        state.page = i < 0 ? 1 : Math.floor(i / size) + 1;
        state.pageTo = null;
    } else if (key !== listKey) {
        state.page = 1;
    }
    listKey = key;
    const pages = Math.max(1, Math.ceil(list.length / size));
    state.page = Math.min(Math.max(1, state.page || 1), pages);
    return { items: list.slice((state.page - 1) * size, state.page * size), pager: pagerHtml(state.page, pages) };
};
// page buttons: the first, the last and the ones around the current page, with … between gaps
const pagerHtml = (current, pages) => {
    if (pages < 2) return '';
    const show = [...new Set([1, current - 1, current, current + 1, pages])]
        .filter((n) => n >= 1 && n <= pages)
        .sort((a, b) => a - b);
    const btn = (n, label, aria) => {
        const ariaLabel = aria ? ` aria-label="${aria}"` : '';
        const isCurrent = n === current && !aria ? ' aria-pressed="true" aria-current="page"' : '';
        return `<button type="button" data-page="${n}"${ariaLabel}${isCurrent}>${label}</button>`;
    };
    const nums = show.map((n, i) => (i && n - show[i - 1] > 1 ? '<span class="gap">…</span>' : '') + btn(n, n)).join('');
    const prev = current > 1 ? btn(current - 1, '‹', 'Faqja para') : '';
    const next = current < pages ? btn(current + 1, '›', 'Faqja mbas') : '';
    return `<nav class="chips pager" aria-label="Faqet">${prev}${nums}${next}</nav>`;
};

// Gramatikë without a search: a tense page, pjesorja / përcjellorja, or another item's cards with chips to switch
const grammarItemView = () => {
    const it = ITEMS.find((x) => x.id === state.item) || ITEMS[0];
    if (TENSE_IDS.includes(it.id)) return tensePage(it.id);
    if (it.id === PARTICIPLE.tense) return nonFiniteView(PARTICIPLE, 'Pjesorja');
    if (it.id === GERUND.tense) return nonFiniteView(GERUND, 'Përcjellorja');
    const cards = ENTRIES
        .filter((e) => e.type === 'gramatike' && e.item === it.id)
        .sort((a, b) => variantRank(a.v) - variantRank(b.v));
    const current = cards.find((e) => e.v === state.v[it.id]) || cards[0];
    const chip = (e) => ({ label: e.v, attrs: `data-v="${esc(e.v)}"`, pressed: e === current });
    const pills = cards.some((e) => e.v) ? chipRow(cards.map(chip), { big: true }) : '';
    const title = `<div class="title-row"><h2>${it.label}</h2>${current ? gramShare(current) : ''}</div>`;
    return `<section class="gview">${title}${pills}${current ? gramCard(current, false) : ''}</section>`;
};
// the Fjalor or Blog list after the filter, the search and (in the admin's preview) the one entry shown
const listOf = (type, filterKey, field, w) => ENTRIES.filter((e) => e.type === type
    && (state[filterKey] === 'all' || e[field] === state[filterKey])
    && matches(e, w)
    && (!state.only || e.id === state.only));
// the Fjalor list as it is filtered, searched and sorted; a search puts the words that fit it best first
const wordsShown = () => {
    const list = listOf('fjale', 'fjalor', 'sub', words());
    list.sort(state.by === 'alpha' ? byAlphabet : (a, b) => a.date.localeCompare(b.date));
    if (state.dir === 'desc') list.reverse();
    const q = words().join(' ');
    return q ? list.sort((a, b) => fit(a, q) - fit(b, q)) : list;
};
// under a word's page: the words before and after it in that list (or in the whole dictionary if it is not in it)
const flipLinks = (e) => {
    const shown = wordsShown();
    const list = shown.includes(e) ? shown : ENTRIES.filter((x) => x.type === 'fjale').sort(byAlphabet);
    const at = list.indexOf(e);
    const link = (x, cls, text) => (x ? `<a class="${cls}" href="#${x.id}">${text(fmt(wordTitle(x)))}</a>` : '');
    return `<nav class="flip" aria-label="Fjalët">${link(list[at - 1], 'before', (t) => `← ${t}`)}${link(list[at + 1], 'after', (t) => `${t} →`)}</nav>`;
};
// the address of the current tab's list: its group's, or the tab's own for "Kit"
const groupHash = () => (!state[state.tab] || state[state.tab] === 'all' ? state.tab : state[state.tab]);
// A verb's tenses stand in equal columns (site.css), each as wide as the widest table among them needs.
const fitTenses = () => {
    const box = view.querySelector('.tenses');
    if (!box) return;
    const widths = [...box.querySelectorAll('.conj')].map((t) => t.offsetWidth);
    box.style.setProperty('--widest', Math.max(250, ...widths) + 'px');
};
// the text font arrives after the first drawing and changes the widths
document.fonts.addEventListener('loadingdone', fitTenses);
export const renderView = () => {
    const w = words();
    // on a phone, an open word has the screen to itself, without the search and the menu (site.css)
    view.parentElement.classList.toggle('word-open', state.tab === 'fjalor' && !!byId[state.open]);
    if (state.tab === 'gramatike' && !w.length) {
        const page = grammarItemView();
        view.innerHTML = page;
        // tense, pjesore and përcjellore pages are never "empty"
        const it = ITEMS.find((x) => x.id === state.item) || ITEMS[0];
        const isVerbPage = TENSE_IDS.includes(it.id) || NON_FINITE.includes(it.id);
        empty.hidden = isVerbPage || !!view.querySelector('article');
        return;
    }
    let html;
    if (state.tab === 'gramatike') {
        const hits = ENTRIES.filter((e) => e.type === 'gramatike' && matches(e, w));
        html = `<div class="list">${hits.map((e) => gramCard(e, true)).join('')}</div>`;
    } else if (state.tab === 'fjalor') {
        const open = byId[state.open];
        if (open) {
            const back = `<a class="back" href="#${groupHash()}">← ${LABEL[state.fjalor] || 'Fjalor'}</a>`;
            html = back + wordCard(open) + flipLinks(open);
        } else {
            const list = wordsShown();
            html = wordList(list, state.by === 'alpha');
        }
    } else {
        const list = listOf('blog', 'blog', 'cat', w);
        list.sort((a, b) => b.date.localeCompare(a.date));
        const pg = paged(list, ['blog', state.blog, w.join(' ')].join('|'));
        html = `<div class="blog">${pg.items.map(blogPost).join('')}</div>${pg.pager}`;
    }
    view.innerHTML = html;
    fitTenses();
    empty.hidden = !!view.querySelector('article, .words');
};

export const render = () => {
    renderTabs();
    renderPanel();
    renderView();
};

const toTop = () => window.scrollTo({ top: 0 });

const setHash = (h) => history.replaceState(null, '', h ? '#' + h : location.pathname);

// a pick in the menu or the sort dropdown
const pick = (kind, value) => {
    state.open = null;
    if (kind === 'sort') {
        [state.by, state.dir] = value.split('|');
        setHash(groupHash());
    } else {
        state[kind] = value;
        if (kind === 'item') {
            search.value = '';
            search.hidden = true;
            renderTabs();
            setHash(slug(LABEL[value]));
        } else {
            setHash(groupHash());
        }
        markMenu();
    }
    renderView();
    toTop();
};

// the tabs, the menu and the sort dropdown
export const wireTabsAndPanel = () => {
    tabsEl.addEventListener('click', (e) => {
        const b = e.target.closest('[data-tab]');
        if (!b) return;
        state.tab = b.dataset.tab;
        state.open = null;
        render();
        setHash(groupHash());
        toTop();
    });

    panel.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-pick]');
        if (b) pick(b.dataset.pick, b.dataset.value);
    });
    // The <select> itself stays in place: replacing it while iOS has its picker open leaves the picker stuck.
    panel.addEventListener('change', (e) => pick(e.target.dataset.pick, e.target.value));
};

// the page buttons
export const wirePager = () => {
    view.addEventListener('click', (e) => {
        const b = e.target.closest('[data-page]');
        if (!b) return;
        state.page = Number(b.dataset.page);
        renderView();
        toTop();
    });
};

// the mood row on a verb's page, and the mood / case row on a Gramatikë page
export const wireMoods = () => {
    // a tense's name on a verb's page opens its Gramatikë page in the same mood
    view.addEventListener('click', (e) => {
        const a = e.target.closest('[data-grammar]');
        if (a) state.v[a.dataset.grammar] = a.closest('.tense').dataset.mood;
    });

    view.addEventListener('click', (e) => {
        const b = e.target.closest('[data-mood-pick], [data-v]');
        if (!b) return;
        if (b.dataset.moodPick) {
            picked.mood = b.dataset.moodPick;
            picked.id = state.open;
        } else {
            state.v[state.item] = b.dataset.v;
            const current = ENTRIES.find((x) => x.type === 'gramatike' && x.item === state.item && x.v === b.dataset.v);
            setHash(current ? current.id : slug(LABEL[state.item]));
        }
        renderView();
        view.querySelector('.chips [aria-pressed="true"]')?.focus({ preventScroll: true });
    });
};

// Redraw a moment after typing stops, so a long list doesn't re-render on every keystroke.
let searchTimer = 0;
const showSearch = () => {
    clearTimeout(searchTimer);
    // a search starts from everything, and clearing it shows everything; in between, a picked group stays
    if (state.searching !== words().length > 0) {
        state.fjalor = 'all';
        state.blog = 'all';
    }
    state.open = null;
    if (state.tab !== 'gramatike') setHash(groupHash());
    renderTabs();
    if (state.tab === 'gramatike') markMenu();
    else renderPanel();
    renderView();
};
// the search box; in Fjalor, Enter opens the first word found
export const wireSearch = () => {
    search.addEventListener('input', () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(showSearch, 120);
    });
    search.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || state.tab !== 'fjalor' || !words().length) return;
        showSearch();
        const first = view.querySelector('.words a');
        if (!first) return;
        search.blur();
        first.click();
    });
};
