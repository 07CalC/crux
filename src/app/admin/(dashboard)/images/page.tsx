import prisma from '@/lib/prisma'
import { deleteImageAction } from '@/lib/actions/admin'
import { Trash2 } from 'lucide-react'

export default async function AdminImagesPage() {
  const images = await prisma.collegeImage.findMany({
    include: { college: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  })

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Moderate Images</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {images.map((img) => (
          <div key={img.id} className="bg-white rounded-lg shadow overflow-hidden border border-gray-200 flex flex-col">
            <img src={img.url} alt="College" className="w-full h-48 object-cover" />
            <div className="p-4 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900">{img.college.name}</p>
                <p className="text-xs text-gray-500">{new Date(img.createdAt).toLocaleDateString()}</p>
              </div>
              <form action={deleteImageAction.bind(null, img.id)} className="mt-4">
                <button className="text-red-600 hover:text-red-800 flex items-center gap-1 text-sm font-medium">
                  <Trash2 className="w-4 h-4" /> Delete
                </button>
              </form>
            </div>
          </div>
        ))}
        {images.length === 0 && <p className="text-gray-500 col-span-full">No images found.</p>}
      </div>
    </div>
  )
}
