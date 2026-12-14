import { contractsJson } from '@/lib/core/schema';

// the chart contracts, data types and error catalogue as JSON, for agents and other languages
export const revalidate = false;

export function GET() {
  return Response.json(contractsJson());
}
