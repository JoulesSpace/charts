import { docsLlms } from '@/lib/source';
import { withSkill } from '@/lib/llms-skill';

// the plain-text docs for agents are English; the chart skill is appended
export const revalidate = false;

export async function GET() {
  return withSkill(await docsLlms.serve('/llms.txt', 'en'), false);
}
