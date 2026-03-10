import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  // update user's auth session
  return await updateSession(request);
}

export const config = {
  matcher: [
    "/table/:path*", // Захищені маршрути
    "/auth/login", // Доступ тільки для неавторизованих
  ],
};
