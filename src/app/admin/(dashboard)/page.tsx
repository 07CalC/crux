import prisma from '@/lib/prisma'

export default async function AdminDashboardPage() {
  const [collegesCount, orcrsCount, reviewsCount, imagesCount] = await Promise.all([
    prisma.college.count(),
    prisma.orcr.count(),
    prisma.review.count(),
    prisma.collegeImage.count(),
  ])

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <p className="text-sm font-medium text-gray-500">Total Colleges</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{collegesCount}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <p className="text-sm font-medium text-gray-500">Total ORCRs</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{orcrsCount}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <p className="text-sm font-medium text-gray-500">Total Reviews</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{reviewsCount}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <p className="text-sm font-medium text-gray-500">Total Images</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{imagesCount}</p>
        </div>
      </div>
    </div>
  )
}
