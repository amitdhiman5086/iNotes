import { handleAiFormat } from "@/features/admin/ai/format";

export async function POST(request: Request) {
  return handleAiFormat(request);
}
