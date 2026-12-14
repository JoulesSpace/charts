import { payloadJsonSchema } from '@/lib/core/payload/schema';

// the JSON Schema of the chart payload, for backends in any language
export const revalidate = false;

export function GET() {
  return Response.json(payloadJsonSchema());
}
