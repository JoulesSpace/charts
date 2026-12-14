import { SKILL_NAME, skillFiles } from '@/lib/skill-files';
import { zip } from '@/lib/zip';

// the agent skill in one download; unzipped into .claude/skills/ it becomes .claude/skills/<name>/SKILL.md
export const revalidate = false;

export function GET() {
  const bytes = zip(skillFiles().map((file) => ({ path: `${SKILL_NAME}/${file.path}`, content: file.content })));
  return new Response(bytes.buffer as ArrayBuffer, {
    headers: { 'Content-Type': 'application/zip', 'Content-Disposition': `attachment; filename="${SKILL_NAME}-skill.zip"` },
  });
}
