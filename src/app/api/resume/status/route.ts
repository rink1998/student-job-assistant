import { connection } from "next/server";
import { NextResponse } from "next/server";
import { getAiProviderStatus } from "@/lib/resume/ai-service";

export async function GET() {
  await connection();
  return NextResponse.json(getAiProviderStatus());
}
