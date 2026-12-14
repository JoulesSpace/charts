import { siteUrl } from '@/lib/shared';
import { skillFiles, withoutFrontMatter } from '@/lib/skill-files';

/**
 * The chart skill as a section of `/llms.txt` (the decision rules plus links to every reference) and of
 * `/llms-full.txt` (every file of the skill). Both read the files `pnpm agent:generate` wrote to `skill/`.
 */
export function llmsSkillSection(full: boolean): string {
  const files = skillFiles();
  if (!files.length) return '';
  const links = files.map((file) => `- [${file.path}](${siteUrl}/skill/${file.path})`).join('\n');
  const intro = `## Chart skill

Which chart when, data types, honest defaults, presets, every prop and every error code, generated from the chart
contracts. Download the installable agent skill: ${siteUrl}/skill.zip (unzip into \`.claude/skills/\`).

${links}`;
  const bodies = (full ? files : files.filter((file) => file.path === 'SKILL.md'))
    .map((file) => {
      const base = `${siteUrl}/skill/${file.path.replace(/[^/]*$/, '')}`;
      const text = withoutFrontMatter(file.content)
        // headings two levels down, below "## Chart skill"
        .replace(/^(#{1,4}) /gm, '##$1 ')
        // links between the skill files become absolute
        .replace(/\]\(((?:\.\.\/|references\/)?[\w-]+\.md)\)/g, (_, target: string) => `](${new URL(target, base).href})`);
      return `<!-- skill/${file.path} -->\n\n${text.trim()}`;
    })
    .join('\n\n');
  return `\n\n${intro}\n\n${bodies}\n`;
}

/** The docs text of an llms route with the skill section appended. */
export async function withSkill(response: Response | undefined, full: boolean): Promise<Response> {
  const docs = response ? await response.text() : '';
  return new Response(docs.trimEnd() + llmsSkillSection(full), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
