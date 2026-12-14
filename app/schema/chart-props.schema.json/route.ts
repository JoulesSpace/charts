import { chartPropsJsonSchema } from '@/lib/core/schema';

// a JSON Schema of the props of every chart, to check a chart spec on a server
export const revalidate = false;

export function GET() {
  return Response.json(chartPropsJsonSchema());
}
