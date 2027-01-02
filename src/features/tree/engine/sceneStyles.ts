// The scene's own style sheet. It is plain CSS because the scene is drawn straight into the page: the
// animations set styles on every frame, which React would be too slow for.
import type { TreeSeed } from '@core/tree';
import { FONT_FAMILY } from '@theme/typography';
import { FOOT_TEXT, SCENE_COLORS } from './palette';

const STYLE_ID = 'tree-scene-styles';

// The smaller texts of a low window and of a card on Start, which is as low.
const smallTexts = (scene = ''): string => [
    `${scene}.tree-metres{font-size:32px;line-height:37px}`,
    `${scene}.tree-header{top:calc(10px + var(--tree-top))}`,
    `${scene}.tree-foot{bottom:calc(10px + var(--tree-bottom))}`,
    `${scene}.tree-title{top:calc(10px + var(--tree-top))}`,
    `${scene}.tree-title h2{font-size:34px;line-height:38px}`,
    `${scene}.tree-title p{font-size:17px;line-height:22px}`,
].join('');
// A card has no safe area of its own. The drop stands beside the small question mark in its corner (#623).
const CARD_RIGHT = 40;

const CSS = `
.tree-scene{position:absolute;inset:0;overflow:hidden;isolation:isolate;background:var(--tree-air);color:${FOOT_TEXT};font:16px/1.4 ${FONT_FAMILY.body700},system-ui,sans-serif;--tree-left:20px;--tree-hint-right:24px;--tree-top:env(safe-area-inset-top,0px);--tree-bottom:env(safe-area-inset-bottom,0px);-webkit-tap-highlight-color:transparent}
.tree-scene *{box-sizing:border-box;margin:0}
.tree-layer,.tree-layer>*,.tree-cover,.tree-gesture{position:absolute;inset:0}
.tree-layer{pointer-events:none}
.tree-layer img{position:absolute;inset:auto;height:auto;max-width:none}
.tree-layer .tree-ring{position:absolute;inset:auto;border-radius:50%;opacity:0}
.tree-layer .tree-ground{inset:auto 0 0;height:12%;background:var(--tree-ground)}
.tree-cover{background:var(--tree-air);opacity:0;pointer-events:none}
.tree-gesture,.tree-water,.tree-wet{pointer-events:none;width:100%;height:100%}
.tree-water,.tree-wet{position:absolute;inset:0;overflow:visible}
.tree-header{position:absolute;left:var(--tree-left);right:20px;top:calc(14px + var(--tree-top));pointer-events:none;color:var(--tree-text);transition:opacity .35s}
.tree-header p{line-height:22px;color:var(--tree-soft-text)}
.tree-metres{font:36px/42px ${FONT_FAMILY.display700},sans-serif;font-variant-numeric:tabular-nums}
.tree-header .tree-today{font-family:${FONT_FAMILY.body800},system-ui,sans-serif}
.tree-supply{position:absolute;right:16px;top:calc(12px + var(--tree-top));width:84px;text-align:center;pointer-events:none;color:var(--tree-text);transition:opacity .35s}
.tree-supply svg{display:block;width:54px;height:67px;margin:0 auto 2px;overflow:visible}
.tree-count{font:17px/20px ${FONT_FAMILY.display600},sans-serif;white-space:nowrap}
.tree-supply.tree-waiting svg{animation:tree-bob 4.4s ease-in-out infinite}
@keyframes tree-bob{50%{transform:translateY(3px)}}
.tree-level{transition:transform .45s cubic-bezier(.3,.9,.4,1)}
.tree-foot{position:absolute;left:24px;right:var(--tree-hint-right);bottom:calc(20px + var(--tree-bottom));height:48px;display:grid;place-items:center;text-align:center;pointer-events:none}
.tree-foot>*{grid-area:1/1}
.tree-hint{font-size:17px;line-height:23px;text-wrap:balance;transition:opacity .25s}
.tree-low .tree-foot>*{background:rgba(20,16,20,.66);border-radius:17px;padding:5px 14px}
.tree-low .tree-hint{font-size:15px;line-height:24px}
.tree-low .tree-foot .tree-plus{padding:1px 16px}
.tree-plus{font:32px/40px ${FONT_FAMILY.display700},sans-serif;opacity:0}
.tree-title{position:absolute;left:var(--tree-left);width:min(66%,280px);top:calc(18px + var(--tree-top));opacity:0;pointer-events:none;color:var(--tree-text)}
.tree-title h2{font:38px/44px ${FONT_FAMILY.display700},sans-serif}
.tree-title p{font-size:18px;line-height:24px;margin-top:4px;text-wrap:balance}
.tree-tap{position:absolute;inset:0;width:100%;height:100%;font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;touch-action:manipulation}
.tree-tap:focus-visible{outline:3px solid #fff;outline-offset:-5px}
.tree-gone{opacity:0!important}
.tree-spoken{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@media (max-height:700px){${smallTexts()}}
.tree-card{--tree-top:0px;--tree-bottom:0px}
${smallTexts('.tree-card ')}
.tree-card .tree-supply{right:${CARD_RIGHT}px}
.tree-card .tree-foot{left:8px;right:8px}
.tree-card .tree-hint{font-size:14px;padding:5px 12px;white-space:nowrap}
.tree-resting .tree-supply svg{animation-play-state:paused}
.tree-calm .tree-supply.tree-waiting svg{animation:none}
.tree-calm .tree-level{transition:none}
`;

/** Puts the style sheet into the page, once. */
export const addSceneStyles = (): void => {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    document.head.append(style);
};

/**
 * Gives a scene the colours of its tree.
 * @param root - The scene's element
 * @param seed - The tree
 */
export const applySceneColors = (root: HTMLElement, seed: TreeSeed): void => {
    const colors = SCENE_COLORS[seed];
    const variables = {
        '--tree-air': colors.air, '--tree-text': colors.text, '--tree-soft-text': colors.softText, '--tree-water': colors.water,
        '--tree-gleam': colors.gleam, '--tree-shine': colors.shine, '--tree-shine-rim': colors.shineRim, '--tree-wet': colors.wet, '--tree-ground': colors.ground,
    };
    for (const [name, value] of Object.entries(variables)) root.style.setProperty(name, value);
};
