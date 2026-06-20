import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname

  if (path.startsWith('/admin') && !path.startsWith('/admin/login')) {
    const adminToken = request.cookies.get('admin_token')?.value
    const expectedPassword = process.env.ADMIN_PASSWORD

    if (!expectedPassword || adminToken !== expectedPassword) {
      return NextResponse.redirect(new URL('/admin/login', request.url))
    }
  }

  // Prevent logged-in admins from seeing the login page
  if (path.startsWith('/admin/login')) {
    const adminToken = request.cookies.get('admin_token')?.value
    const expectedPassword = process.env.ADMIN_PASSWORD
    if (expectedPassword && adminToken === expectedPassword) {
      return NextResponse.redirect(new URL('/admin', request.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*'],
}
