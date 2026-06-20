'use client'

import { useState, useTransition } from 'react'
import { uploadOrcrCsvAction } from '@/lib/actions/admin'
import { FileUp, AlertTriangle, CheckCircle } from 'lucide-react'

export default function OrcrsUploadPage() {
  const [isPending, startTransition] = useTransition()
  const [result, setResult] = useState<{ error?: string, success?: string, missingColleges?: string[] } | null>(null)

  function handleSubmit(formData: FormData) {
    setResult(null)
    startTransition(async () => {
      const res = await uploadOrcrCsvAction(formData)
      setResult(res)
    })
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Upload ORCR Data</h1>
      <p className="text-gray-600 max-w-3xl">
        Upload a CSV file containing opening and closing ranks for various counsellings. 
        The CSV must include the following headers: <br/>
        <code className="text-sm bg-gray-200 px-1 py-0.5 rounded">year, round, type, exam, institute, academicProgramName, quota, seatType, gender, openRank, closeRank, marks</code>
        <br/><br/>
        The <b>institute</b> name must EXACTLY match the College name in the database.
      </p>

      <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
        <form action={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">CSV File</label>
            <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
              <div className="space-y-1 text-center">
                <FileUp className="mx-auto h-12 w-12 text-gray-400" />
                <div className="flex text-sm text-gray-600 justify-center">
                  <label htmlFor="file-upload" className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500">
                    <span>Upload a file</span>
                    <input id="file-upload" name="file" type="file" accept=".csv" className="sr-only" required />
                  </label>
                </div>
                <p className="text-xs text-gray-500">CSV up to 10MB</p>
              </div>
            </div>
          </div>

          <button 
            type="submit" 
            disabled={isPending}
            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
          >
            {isPending ? 'Uploading and Parsing...' : 'Upload Data'}
          </button>
        </form>

        {result?.error && (
          <div className="mt-4 p-4 bg-red-50 text-red-700 rounded-md flex items-start gap-3 border border-red-200">
            <AlertTriangle className="w-5 h-5 flex-shrink-0" />
            <div>{result.error}</div>
          </div>
        )}

        {result?.success && (
          <div className="mt-4 p-4 bg-green-50 text-green-700 rounded-md flex items-start gap-3 border border-green-200">
            <CheckCircle className="w-5 h-5 flex-shrink-0" />
            <div>
              <p className="font-bold">{result.success}</p>
              {result.missingColleges && result.missingColleges.length > 0 && (
                <div className="mt-2 text-sm text-orange-800 bg-orange-100 p-3 rounded">
                  <p className="font-semibold mb-1">Could not match these institutes to any college in the DB (rows skipped):</p>
                  <ul className="list-disc pl-5 space-y-1 max-h-40 overflow-y-auto">
                    {result.missingColleges.map((c, i) => <li key={i}>{c}</li>)}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
