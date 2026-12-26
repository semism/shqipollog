// The theme button: goes through light ("bardh"), dark ("zi") and navy ("blu") and remembers the choice.

const THEMES = [['light', 'bardh'], ['dark', 'zi'], ['navy', 'blu']];

export const wireTheme = (changed = () => {}) => {
    const button = document.getElementById('theme');
    const root = document.documentElement;
    const at = () => THEMES.findIndex(([id]) => id === root.dataset.theme);
    const label = () => {
        const text = `Tema: ${THEMES[at()][1]}. Ndroe temën`;
        button.title = text;
        button.setAttribute('aria-label', text);
    };
    label();
    button.addEventListener('click', () => {
        root.dataset.theme = THEMES[(at() + 1) % THEMES.length][0];
        try { localStorage.setItem('shqipollog-theme', root.dataset.theme); } catch (e) {}
        label();
        changed();
    });
};
