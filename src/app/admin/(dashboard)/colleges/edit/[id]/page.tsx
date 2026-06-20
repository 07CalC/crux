import prisma from '@/lib/prisma'
import { updateCollegeAction } from '@/lib/actions/admin'
import { notFound } from 'next/navigation'
import Link from 'next/link'

export default async function EditCollegePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const college = await prisma.college.findUnique({
    where: { id }
  })

  if (!college) {
    notFound()
  }

  // Bind the ID to the action
  const updateCollegeWithId = updateCollegeAction.bind(null, id)

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Edit College: {college.name}</h1>
        <Link href="/admin/colleges" className="text-sm text-blue-600 hover:underline">
          Back to Colleges
        </Link>
      </div>

      <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
        <form action={updateCollegeWithId} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700">Bongs</label>
              <input type="number" name="bongs" defaultValue={college.bongs} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">NIRF Ranking</label>
              <input type="number" name="nirf" defaultValue={college.nirf || ''} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Total Students</label>
              <input type="number" name="totalStudents" defaultValue={college.totalStudents || ''} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Male Students</label>
              <input type="number" name="maleStudents" defaultValue={college.maleStudents || ''} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Female Students</label>
              <input type="number" name="femaleStudents" defaultValue={college.femaleStudents || ''} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md" />
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <input type="checkbox" name="moderated" id="moderated" defaultChecked={college.moderated} className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500" />
            <label htmlFor="moderated" className="text-sm font-medium text-gray-700">Moderated (Approved to show)</label>
          </div>

          <div className="pt-4 flex justify-end">
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500">
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
