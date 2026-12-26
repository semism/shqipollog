// The Fjalor list: one line per word. A line opens the word's page.

import { SHARED } from '../shared.js';
import { day, wordTitle } from './data.js';
import { fmt, norm } from './format.js';
import { playBtns, posOf, stdOf } from './cards.js';

const { ALPHABET, letterOf, sortWord } = SHARED;
const rank = (e) => {
    const letter = letterOf(sortWord(e));
    return letter ? ALPHABET.indexOf(letter) : ALPHABET.length;
};
export const byAlphabet = (a, b) => rank(a) - rank(b) || sortWord(a).localeCompare(sortWord(b), 'sq');

// how well a word fits a search: it starts with it, its std does, it has it somewhere, or only its page's text does
export const fit = (e, search) => {
    const word = norm(sortWord(e));
    if (word.startsWith(search)) return 0;
    if (norm(stdOf(e) || '').startsWith(search)) return 1;
    return word.includes(search) ? 2 : 3;
};

// letter: shown before the word, or '' to leave its column empty; undefined for a list without that column
const row = (e, { letter, withDate }) => {
    const std = stdOf(e);
    // a phone's narrow rows leave the gender out (site.css)
    const kind = fmt(posOf(e) || '').replace(/, gjinia .+$/, '<span class="gender">$&</span>');
    return `<li>
        <a href="#${e.id}">
            ${letter === undefined ? '' : `<span class="letter" aria-hidden="true">${letter}</span>`}
            <span class="word">${fmt(wordTitle(e) || std || '')}</span>
            <span class="pos">${kind}</span>
            <span class="std">${std ? '<span class="key">std: </span>' + fmt(std) : ''}</span>
            ${withDate ? `<span class="meta">${day(e.date)}</span>` : ''}
        </a>${playBtns(e, 1)}
    </li>`;
};
const capital = (letter) => letter[0].toUpperCase() + letter.slice(1);
// alphabetical: the first word of each letter has the letter beside it; otherwise each word has its date
export const wordList = (list, alphabetical) => {
    if (!list.length) return '';
    const letters = list.map((e) => letterOf(sortWord(e)) || '…');
    const rows = list.map((e, i) => row(e, alphabetical
        ? { letter: letters[i] === letters[i - 1] ? '' : capital(letters[i]) }
        : { withDate: true }));
    const names = `<div class="words-head" aria-hidden="true">${alphabetical ? '<span></span>' : ''}<span>fjala</span><span>lloji</span><span>std</span></div>`;
    return `<div class="word-table${alphabetical ? ' lettered' : ''}">${names}<ul class="words">${rows.join('')}</ul></div>`;
};
