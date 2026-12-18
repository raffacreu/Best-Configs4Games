import { NextResponse } from "next/server";
import { probeHardware } from "@/lib/hardware";

export const dynamic = "force-dynamic";

export async function GET() {
  const hardware = await probeHardware();
  return NextResponse.json(hardware);
}
