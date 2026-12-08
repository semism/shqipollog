// The theme button: six palettes, its colours and name.

const themeBtn = document.getElementById('theme');
// Six palettes, from darkest page to lightest. The button is painted in the current one's colours (page on the
// left, cards on the right) and its name sits next to it. Where the two are close, the card side is drawn a little
// stronger so the split still shows.
const THEMES = [
    ['black', 'zi', '#141414', '#3a3a3a'],
    ['dark', 'baltë', '#06302c', '#76331a'],
    ['grass', 'bar', '#06302c', '#f5ead8'],
    ['soil', 'traull', '#c8b79b', '#8f4e2f'],
    ['light', 'letër', '#ece3d3', '#c9b08c'],
    ['white', 'bardh', '#ffffff', '#d4d4d4'],
];
const themeName = document.getElementById('theme-name');
const themeIndex = () => Math.max(0, THEMES.findIndex((t) => t[0] === document.documentElement.dataset.theme));
const setThemeLabel = () => {
    const [, name, page, card] = THEMES[themeIndex()];
    themeBtn.style.background = `linear-gradient(90deg, ${page} 50%, ${card} 50%)`;
    themeName.textContent = name;
    themeBtn.title = 'Ndroe temën';
    themeBtn.setAttribute('aria-label', `Tema: ${name}. Ndroe temën`);
};

// the theme button
export const wireTheme = () => {
    setThemeLabel();
    themeBtn.addEventListener('click', () => {
        const next = THEMES[(themeIndex() + 1) % THEMES.length][0];
        document.documentElement.dataset.theme = next;
        try { localStorage.setItem('shqipollog-theme', next); } catch (e) {}
        setThemeLabel();
    });
};
