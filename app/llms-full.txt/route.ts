import { docsLlms } from '@/lib/source';

// the plain-text docs for agents are English
export const revalidate = false;

export async function GET() {
  return (await docsLlms.serve('/llms-full.txt', 'en'))!;
}
