import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

/** The name of the skill: the folder it is installed in and the `name` in its front matter. */
export const SKILL_NAME = 'charts';

/** The folder of the generated agent skill (`pnpm agent:generate`). */
const skillDir = join(process.cwd(), 'skill');

export type SkillFile = { path: string; content: string };

function walk(dir: string): string[] {
  return readdirSync(dir)
    .sort()
    .flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? walk(path) : [path];
    });
}

/** Every file of the skill, `SKILL.md` first, paths relative to the skill folder with forward slashes. */
export function skillFiles(): SkillFile[] {
  if (!existsSync(skillDir)) return [];
  const files = walk(skillDir).map((path) => ({
    path: relative(skillDir, path).replace(/\\/g, '/'),
    content: readFileSync(path, 'utf8').replace(/\r\n/g, '\n'),
  }));
  return files.sort((a, b) => Number(b.path === 'SKILL.md') - Number(a.path === 'SKILL.md'));
}

/** A skill file without its YAML front matter, for pasting into plain-text docs. */
export const withoutFrontMatter = (text: string) => text.replace(/^---\n[\s\S]*?\n---\n+/, '');
