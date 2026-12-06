import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Ścieżki wymagające zalogowania. */
const PROTECTED_PATHS = ["/moje-kursy", "/panel-nauczyciela", "/panel-admina", "/certyfikat"];

/**
 * Odświeża sesję Supabase (ciasteczka) przy każdym żądaniu
 * i przekierowuje niezalogowanych z chronionych podstron na /logowanie.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl!, supabaseKey!, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // getClaims weryfikuje podpis tokenu lokalnie (klucze ES256 projektu), bez zapytania do Supabase Auth
  // przy każdym żądaniu – w razie potrzeby sam odświeża wygasłą sesję.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims?.sub ? data.claims : null;

  const path = request.nextUrl.pathname;
  const needsAuth = PROTECTED_PATHS.some((p) => path === p || path.startsWith(`${p}/`));

  if (!user && needsAuth) {
    const url = request.nextUrl.clone();
    url.pathname = "/logowanie";
    url.search = "";
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }

  return response;
}
