// "shpërndaj" (share sheet or copy the link) and "ruaj" (the card as a PNG, drawn with docs/vendor/html2canvas).

import { LABEL } from './labels.js';

// the "shpërndaj" buttons
export const wireShare = () => {
    document.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-share]');
        if (!b) return;
        const url = `${location.origin}${location.pathname}#${b.dataset.share}`;
        if (navigator.share && matchMedia('(pointer: coarse)').matches) {
            try { await navigator.share({ title: b.dataset.title, url }); } catch (err) { /* closed the share sheet */ }
            return;
        }
        try {
            await navigator.clipboard.writeText(url);
            b.textContent = 'u kopjau';
        } catch (err) {
            b.textContent = url;
        }
        setTimeout(() => { b.textContent = 'shpërndaj'; }, 1600);
    });
};

// "ruaj": the card as a PNG. html2canvas (docs/vendor, loaded on first use) draws it; it is then set on the page colour
// with the site's name, and handed to the share sheet (phones) or shown in a popup that asks before downloading.
let h2c = null;
const loadH2c = () => h2c || (h2c = new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = 'vendor/html2canvas.min.js';
    s.onload = () => ok(window.html2canvas);
    s.onerror = () => { h2c = null; fail(new Error('html2canvas')); };
    document.head.append(s);
}));
// what changes in html2canvas's copy of the card before it is drawn
const prepareCopy = (doc, width) => {
    const c = doc.querySelector('[data-snap]');
    // controls and links mean nothing in a picture
    c.querySelectorAll('.share-row, .share, .vpick, .vsug, .play, .to-word').forEach((x) => x.remove());
    c.querySelectorAll('.table-wrap').forEach((x) => { x.style.overflow = 'visible'; });
    c.querySelectorAll('.std a').forEach((x) => { x.style.textDecoration = 'none'; });
    // a tense page's card has its title outside it: put the tense (and mood) on top
    if (c.dataset.tense && !c.querySelector('h3')) {
        const t = doc.createElement('h3');
        t.textContent = (LABEL[c.dataset.tense] || '') + (c.dataset.mood ? ', ' + c.dataset.mood : '');
        c.prepend(t);
    }
    // one tense of a verb: it stands alone, outside the page's grid; put the verb, its std and its pjesore on top, and the mood after the tense's name
    if (c.classList.contains('tense')) {
        Object.assign(c.style, { gridTemplateRows: 'none', gridRow: 'auto' });
        const t = doc.createElement('h3');
        t.textContent = c.dataset.word;
        c.querySelector('h4').append(', ' + c.dataset.mood);
        const facts = c.closest('.word-page').querySelector('.facts').cloneNode(true);
        facts.querySelectorAll('.pos, .play').forEach((x) => x.remove());
        facts.querySelectorAll('a').forEach((x) => { x.style.textDecoration = 'none'; });
        facts.style.margin = '0 0 8px';
        c.prepend(t, facts);
    }
    // only as wide as what is in it
    Object.assign(c.style, { width: 'max-content', minWidth: 'min(250px, 100%)', maxWidth: width + 'px', outline: 'none' });
    // no divider line above a lone card
    Object.assign(c.style, { borderTop: '0', paddingTop: '0', paddingBottom: '0' });
};
const cardPng = async (card) => {
    const html2canvas = await loadH2c();
    await document.fonts.ready;
    const scale = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
    // wide tables scroll inside the card: widen the copy so they show in full
    const hiddenWidths = [...card.querySelectorAll('.table-wrap')].map((t) => t.scrollWidth - t.clientWidth);
    const width = card.offsetWidth + Math.max(0, ...hiddenWidths);
    card.dataset.snap = '';
    let shot;
    try {
        shot = await html2canvas(card, {
            scale,
            backgroundColor: null,
            logging: false,
            windowWidth: Math.max(window.innerWidth, width + 64),
            onclone: (doc) => prepareCopy(doc, width),
        });
    } finally {
        delete card.dataset.snap;
    }
    const page = getComputedStyle(document.body);
    const pad = 28 * scale, foot = 24 * scale;
    const out = document.createElement('canvas');
    out.width = shot.width + pad * 2;
    out.height = shot.height + pad * 2 + foot;
    const ctx = out.getContext('2d');
    ctx.fillStyle = page.backgroundColor;
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(shot, pad, pad);
    ctx.font = `${12 * scale}px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`;
    ctx.fillStyle = page.color;
    ctx.globalAlpha = 0.6;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('shqipollog.com', out.width - pad, out.height - pad * 0.7);
    return new Promise((ok) => out.toBlob(ok, 'image/png'));
};
// The popup: the picture, with "ruaj" to download it. Closes on either button, on a click outside it and on Escape.
const askToDownload = (blob, name) => {
    const url = URL.createObjectURL(blob);
    const box = document.createElement('dialog');
    box.className = 'save-box';
    box.setAttribute('aria-label', 'Ruaj foton');
    box.innerHTML = `<div class="save-inner">
        <img src="${url}" alt="">
        <div class="save-buttons">
            <button type="button" data-answer="no">anulo</button>
            <button type="button" data-answer="yes" autofocus>ruaj</button>
        </div>
    </div>`;
    box.addEventListener('click', (e) => {
        const answer = e.target.dataset.answer;
        if (answer === 'yes') {
            const a = Object.assign(document.createElement('a'), { href: url, download: name });
            box.append(a);
            a.click();
        }
        // .save-inner fills the dialog, so a click on the dialog itself is one outside the box
        if (answer || e.target === box) box.close();
    });
    box.addEventListener('close', () => {
        box.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
    });
    document.body.append(box);
    box.showModal();
};
const savePng = async (blob, name) => {
    const file = new File([blob], name, { type: 'image/png' });
    const onPhone = matchMedia('(pointer: coarse)').matches;
    const canShareFile = onPhone && navigator.canShare && navigator.canShare({ files: [file] });
    if (canShareFile) {
        try {
            await navigator.share({ files: [file] });
            return;
        } catch (err) {
            if (err.name === 'AbortError') return;
            // the share sheet did not open: ask here instead
        }
    }
    askToDownload(blob, name);
};

// the "ruaj" buttons
export const wireSave = () => {
    document.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-save]');
        if (!b || b.disabled) return;
        // a Gramatikë page has its buttons beside the title, above the card
        const card = b.closest('.tense, .entry, .post') || b.closest('.gview')?.querySelector('.entry');
        if (!card) return;
        b.disabled = true;
        b.textContent = 'po ruhet…';
        try {
            await savePng(await cardPng(card), `shqipollog-${b.dataset.save || 'karta'}.png`);
            b.textContent = 'ruaj';
        } catch (err) {
            b.textContent = 's’u ruajt';
            setTimeout(() => { b.textContent = 'ruaj'; }, 1600);
        }
        b.disabled = false;
    });
};
