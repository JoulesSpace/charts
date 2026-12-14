import { skillFiles } from '@/lib/skill-files';

// the agent skill as raw files: /skill/SKILL.md, /skill/references/*.md
export const revalidate = false;
export const dynamicParams = false;

export async function GET(_req: Request, { params }: RouteContext<'/skill/[...path]'>) {
  const { path } = await params;
  const file = skillFiles().find((item) => item.path === path.join('/'));
  if (!file) return new Response(null, { status: 404 });
  return new Response(file.content, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}

export function generateStaticParams() {
  return skillFiles().map((file) => ({ path: file.path.split('/') }));
}
