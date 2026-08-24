import { renderAppIcon } from "@/lib/app-icon";

export async function GET() {
  return await renderAppIcon(192);
}
