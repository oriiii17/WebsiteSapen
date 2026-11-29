import { NextRequest, NextResponse } from "next/server";

const localePath = /^\/(id|en)(?=\/|$)/;

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (pathname === "/") {
    const destination = request.nextUrl.clone();
    destination.pathname = "/id";
    return NextResponse.redirect(destination);
  }

  const match = pathname.match(localePath);
  if (!match) return NextResponse.next();
  const locale = match[1];
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-sapen-locale", locale);
  requestHeaders.set("x-sapen-pathname", pathname);
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/((?!api(?:/|$)|_next(?:/|$)|assets(?:/|$)|favicon\\.ico$|sitemap\\.xml$|robots\\.txt$).*)"],
};
