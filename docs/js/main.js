// Starting the site: boot() prepares the entries, hooks up every control, then opens what the address (#…) points to.
// Also: coming back to the same place after a refresh, and the phone's sliding top bar.

import { TAXONOMY } from '../taxonomy.js';
import { ITEMS, TABS } from './labels.js';
import { byId, ENTRIES, prepareEntries } from './data.js';
import { slug } from './format.js';
import { wireVerbPicker } from './tense-pages.js';
import {
    listKey, render, search, state, TAB_OF_TYPE, wireMoods, wirePager, wireSearch, wireTabsAndPanel,
} from './views.js';
import { wirePlayer } from './audio.js';
import { wireSave, wireShare } from './share-save.js';
import { wireTheme } from './theme.js';

// #… in the address: a tab, a Fjalor or Blog group, a Gramatikë item, or one entry
const openHash = () => {
    const h = decodeURIComponent(location.hash.slice(1));
    let target = null;
    // leaving the Fjalor list for a word keeps the list's scroll position for the way back
    const wasOpen = state.open;
    if (state.tab === 'fjalor' && !wasOpen) state.listY = scrollY;
    state.open = null;
    const item = ITEMS.find((x) => slug(x.label) === h);
    if (!h || TABS.some((t) => t.id === h)) {
        state.tab = h || 'fjalor';
        if (state.tab === 'fjalor') state.fjalor = 'all';
    } else if (TAXONOMY.dictionaryCategories.some((x) => x.id === h)) {
        state.tab = 'fjalor';
        state.fjalor = h;
    } else if (TAXONOMY.blog.some((x) => x.id === h)) {
        state.tab = 'blog';
        state.blog = h;
    } else if (item) {
        state.tab = 'gramatike';
        state.item = item.id;
    } else if (byId[h]) {
        const e = byId[h];
        state.tab = TAB_OF_TYPE[e.type];
        if (e.type !== 'fjale') search.value = '';
        if (e.type === 'gramatike') {
            state.item = e.item;
            state.v[e.item] = e.v;
        } else if (e.type === 'fjale') {
            state.open = h;
            if (state.fjalor !== e.sub) state.fjalor = 'all';
        } else {
            state.blog = 'all';
            state.pageTo = h;
            target = h;
        }
    }
    render();
    if (state.open) window.scrollTo(0, 0);
    else if (wasOpen && state.tab === 'fjalor') window.scrollTo(0, state.listY || 0);
    const el = target && !state.restore && document.getElementById(target);
    if (el) {
        el.classList.add('focus');
        el.scrollIntoView({ block: 'start' });
    }
};

const boot = (ALL, focus, withDrafts) => {
    prepareEntries(ALL, withDrafts);
    // in the order they were always hooked up
    wireTabsAndPanel();
    wireShare();
    wirePlayer();
    wireSave();
    wirePager();
    wireVerbPicker();
    wireMoods();
    wireSearch();
    wireTheme();

    if (focus !== undefined && ENTRIES[focus]) {
        state.only = ENTRIES[focus].id;
        history.replaceState(null, '', '#' + ENTRIES[focus].id);
    }
    // A refresh comes back to where you were: same #…, same Fjalor group, same list page, same scroll position.
    // (The browser can't restore the scroll by itself: the content is drawn only after entries.json loads.)
    const PLACE = 'shqipollog-place';
    const reloaded = (performance.getEntriesByType('navigation')[0] || {}).type === 'reload';
    let place = null;
    if (!PREVIEW) {
        if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
        try { place = reloaded ? JSON.parse(sessionStorage.getItem(PLACE) || 'null') : null; } catch (e) {}
        if (place && place.hash !== location.hash) place = null;
        window.addEventListener('pagehide', () => {
            const where = { hash: location.hash, y: Math.round(scrollY), page: state.page, list: listKey, group: state.fjalor };
            try { sessionStorage.setItem(PLACE, JSON.stringify(where)); } catch (e) {}
        });
    }
    // Phone: the sticky bar slides away while scrolling down and comes back on any scroll up.
    const bar = document.querySelector('.bar');
    const narrow = matchMedia('(max-width: 900px)');
    let lastY = scrollY;
    window.addEventListener('scroll', () => {
        const y = scrollY;
        const dy = y - lastY;
        if (Math.abs(dy) < 6) return;
        lastY = y;
        const past = narrow.matches && y > bar.offsetHeight;
        bar.classList.toggle('tucked', past && dy > 0);
    }, { passive: true });

    if (place) {
        state.restore = place;
        // the Fjalor group a word was opened from, for its back link
        state.fjalor = place.group || 'all';
    }
    window.addEventListener('hashchange', openHash);
    openHash();
    if (place) {
        state.restore = null;
        window.scrollTo(0, place.y);
    }
};

const PREVIEW = new URLSearchParams(location.search).has('preview') && window.parent !== window;
if (PREVIEW) {
    document.documentElement.classList.add('preview');
    window.addEventListener('message', (m) => {
        if (m.origin !== location.origin || !m.data || !Array.isArray(m.data.entries)) return;
        boot(m.data.entries, m.data.focus, true);
    }, { once: true });
    window.parent.postMessage('ready', location.origin);
} else {
    fetch('entries.json')
        .then((r) => r.json())
        .then((list) => boot(list));
}
