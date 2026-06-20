import Link from 'next/link'
import { logoutAction } from '@/lib/actions/admin'
import { LayoutDashboard, GraduationCap, FileSpreadsheet, Image as ImageIcon, MessageSquare, LogOut } from 'lucide-react'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies()
  const token = cookieStore.get('admin_token')?.value
  const expectedPassword = process.env.ADMIN_PASSWORD

  if (!expectedPassword || token !== expectedPassword) {
    redirect('/admin/login')
  }

  return (
    <div className="flex h-screen bg-gray-100 text-black">
      {/* Sidebar */}
      <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-800">Crux Admin</h2>
        </div>
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          <Link href="/admin" className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-gray-50 text-gray-700">
            <LayoutDashboard className="w-5 h-5" /> Dashboard
          </Link>
          <Link href="/admin/colleges" className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-gray-50 text-gray-700">
            <GraduationCap className="w-5 h-5" /> Colleges
          </Link>
          <Link href="/admin/orcrs" className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-gray-50 text-gray-700">
            <FileSpreadsheet className="w-5 h-5" /> ORCR Upload
          </Link>
          <Link href="/admin/images" className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-gray-50 text-gray-700">
            <ImageIcon className="w-5 h-5" /> Images
          </Link>
          <Link href="/admin/reviews" className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-gray-50 text-gray-700">
            <MessageSquare className="w-5 h-5" /> Reviews
          </Link>
        </nav>
        <div className="p-4 border-t border-gray-200">
          <form action={logoutAction}>
            <button type="submit" className="flex items-center gap-3 px-3 py-2 w-full rounded-md hover:bg-red-50 text-red-600">
              <LogOut className="w-5 h-5" /> Logout
            </button>
          </form>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto bg-gray-50 p-8">
        {children}
      </div>
    </div>
  )
}
