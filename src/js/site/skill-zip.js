// Skill files (skill/**/*.md, bundled as raw text at build time) and the zip builder behind the Download button.
import { zipSync, strToU8 } from 'fflate';

const RAW = import.meta.glob('../../../skill/**/*.md', { query: '?raw', import: 'default', eager: true });

// "../../../skill/references/options.md" -> "references/options.md"
export const skillKey = (globPath) => globPath.replace(/^.*?\/skill\//, '');

export const SKILL_FILES = Object.fromEntries(Object.entries(RAW).map(([p, text]) => [skillKey(p), text]));

// Entries are prefixed "scrollbar/" so unzipping inside .claude/skills/ gives .claude/skills/scrollbar/SKILL.md.
export function buildSkillZip(files) {
    const entries = {};
    for (const [path, text] of Object.entries(files)) entries[`scrollbar/${path}`] = strToU8(text);
    return zipSync(entries);
}
