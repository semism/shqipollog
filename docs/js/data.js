// The entries the site shows, and what every entry gets once it is loaded: its link id, its search text,
// a Gramatikë entry's item and forms. prepareEntries() fills ENTRIES, VERBS, byId and helperWord; boot() calls it first.

import { TAXONOMY } from '../taxonomy.js';
import { SHARED } from '../shared.js';
import { LABEL, TABS } from './labels.js';
import { norm, slug } from './format.js';
import { gramForms } from './tables.js';

export let ENTRIES = [];
export let VERBS = [];
export let byId = {};
export let helperWord = null;   // the helper verb (kom), whose recordings fill in other verbs' compound tenses


export const { asList, day, PERSON_KEYS, PERSON_LABEL, personsOf, CASES, comboKey, COMBOS } = SHARED;

// what an entry says, for the search: not its ids, dates and file names
const NOT_TEXT = ['id', 'type', 'sub', 'cat', 'item', 'date', 'tense', 'mood', 'gender', 'adverbKinds', 'audio', 'audios', 'video'];
const texts = (x) => {
    if (!x) return [];
    if (typeof x === 'string') return [x];
    if (Array.isArray(x)) return x.flatMap(texts);
    return Object.entries(x).flatMap(([k, v]) => (NOT_TEXT.includes(k) ? [] : texts(v)));
};
export const wordTitle = (e) => {
    if (e.word) return e.word;
    return (e.words || []).map((w) => (e.sub === 'mbiemra' ? SHARED.adjHead(w) : w.word)).join(', ');
};
export const titleOf = (e) => {
    if (e.type === 'gramatike') return LABEL[e.item];
    return e.type === 'fjale' ? wordTitle(e) : e.title;
};

// Every entry's link id (#vdore): fixed by e.id, else from its title; a taken one gets -2, -3…
// what a link id is made from
const idSource = (e) => {
    if (e.type === 'gramatike') return `${LABEL[e.item]} ${e.v || ''}`;
    return e.type === 'fjale' ? wordTitle(e) : e.title;
};

// a text as plain lowercase words
export const wordsOf = (t) => norm(t).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
// the words around a noun's forms: (ni) mac, i/e macës, pi macës
const PARTICLES = ['ni', 'i', 'e', 'pi'];
// What a search looks through. names: the word and its std, matched anywhere in them; haystack: everything else the entry
// says, matched from the start of a word; kinds: folje, femërore…, matched only when typed in full.
const prepareSearch = (e) => {
    const names = [titleOf(e), e.std, ...(e.words || []).flatMap((w) => [w.word, w.std])];
    const nounForms = e.sub === 'emra' ? texts(SHARED.nounDerived(e)).flatMap(wordsOf).filter((w) => !PARTICLES.includes(w)) : [];
    e.names = ' ' + wordsOf(names.filter(Boolean).join(' ')).join(' ');
    e.haystack = ' ' + [...wordsOf(texts(e).join(' ')), ...nounForms].join(' ');
    e.kinds = wordsOf([LABEL[e.sub], LABEL[e.cat], e.gender].filter(Boolean).join(' '));
};
export const matches = (e, words) => words.every((w) => e.names.includes(w) || e.haystack.includes(' ' + w) || e.kinds.includes(w));

export const prepareEntries = (ALL, withDrafts) => {
    // Drafts stay off the site, but hidden verbs can still be shown as a tense's examples.
    ENTRIES = withDrafts ? ALL : ALL.filter((e) => !e.draft);
    VERBS = ALL
        .filter((e) => e.type === 'fjale' && e.sub === 'folje')
        .flatMap((e) => (e.words || []).map((w) => ({ w, e })));
    helperWord = (VERBS.find((v) => SHARED.isHelper(v.w)) || {}).w;

    ENTRIES.forEach((e) => {
        if (e.type !== 'gramatike') return;
        e.item = e.tense || e.pronoun;
        e.v = e.mood || e.case;
    });

    // Every entry's link id (#vdore): fixed by e.id, else from its title; a taken one gets -2, -3…
    const used = new Set([...TABS, ...TAXONOMY.dictionaryCategories, ...TAXONOMY.blog].map((x) => x.id));
    ENTRIES.forEach((e) => {
        const base = e.id || slug(idSource(e));
        let id = base;
        for (let n = 2; used.has(id); n++) id = base + '-' + n;
        used.add(id);
        e.id = id;
        e.key = titleOf(e).toLowerCase().replace(/[“”"’']/g, '');
        prepareSearch(e);
    });
    byId = Object.fromEntries(ENTRIES.map((e) => [e.id, e]));
    ENTRIES.forEach((e) => { if (e.type === 'gramatike') e.forms = gramForms(e); });
};
