import prisma from '@/lib/prisma'
import { deleteReviewAction } from '@/lib/actions/admin'
import { Trash2, Star } from 'lucide-react'

export default async function AdminReviewsPage() {
  const reviews = await prisma.review.findMany({
    include: { college: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  })

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Moderate Reviews</h1>
      <div className="bg-white rounded-lg shadow overflow-hidden border border-gray-200">
        <ul className="divide-y divide-gray-200">
          {reviews.map((review) => (
            <li key={review.id} className="p-6 hover:bg-gray-50">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-sm font-medium text-gray-900">{review.college.name}</h3>
                  <div className="flex items-center mt-1">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className={`w-4 h-4 ${i < review.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`} />
                    ))}
                  </div>
                  <p className="mt-2 text-sm text-gray-600">{review.comment}</p>
                  <p className="mt-2 text-xs text-gray-400">{new Date(review.createdAt).toLocaleDateString()}</p>
                </div>
                <form action={deleteReviewAction.bind(null, review.id)}>
                  <button className="text-red-600 hover:text-red-800 flex items-center gap-1 text-sm font-medium p-2 rounded-md hover:bg-red-50">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </li>
          ))}
          {reviews.length === 0 && <li className="p-6 text-gray-500">No reviews found.</li>}
        </ul>
      </div>
    </div>
  )
}
