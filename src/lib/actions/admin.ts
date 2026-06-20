'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

export async function loginAction(formData: FormData) {
  const password = formData.get('password')
  const expectedPassword = process.env.ADMIN_PASSWORD

  if (!expectedPassword) {
    throw new Error('ADMIN_PASSWORD not configured in environment')
  }

  if (password === expectedPassword) {
    const cookieStore = await cookies();
    cookieStore.set('admin_token', password.toString(), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7 // 1 week
    })
    redirect('/admin')
  }

  return { error: 'Invalid password' }
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete('admin_token')
  redirect('/admin/login')
}

import prisma from '@/lib/prisma'
import { revalidatePath } from 'next/cache'

export async function updateCollegeAction(id: string, formData: FormData) {
  const bongs = parseInt(formData.get('bongs') as string) || 0
  const totalStudents = parseInt(formData.get('totalStudents') as string) || null
  const maleStudents = parseInt(formData.get('maleStudents') as string) || null
  const femaleStudents = parseInt(formData.get('femaleStudents') as string) || null
  const nirf = parseInt(formData.get('nirf') as string) || null
  const moderated = formData.get('moderated') === 'on'

  await prisma.college.update({
    where: { id },
    data: {
      bongs,
      totalStudents,
      maleStudents,
      femaleStudents,
      nirf,
      moderated,
    }
  })

  revalidatePath('/admin/colleges')
  redirect('/admin/colleges')
}

// Simple CSV line parser
function parseCsvLine(text: string) {
  let inQuote = false;
  let current = '';
  const result = [];
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"' && text[i + 1] === '"') {
      current += '"';
      i++;
    } else if (char === '"') {
      inQuote = !inQuote;
    } else if (char === ',' && !inQuote) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

export async function uploadOrcrCsvAction(formData: FormData) {
  const file = formData.get('file') as File;
  if (!file || typeof file === 'string') {
    return { error: 'No file provided' };
  }

  const text = await file.text();
  const lines = text.split(/\r?\n/).filter(line => line.trim() !== '');

  if (lines.length < 2) return { error: 'CSV is empty or missing headers' };

  // Headers: year,round,type,exam,institute,academicProgramName,quota,seatType,gender,openRank,closeRank,marks
  const headers = parseCsvLine(lines[0]).map(h => h.trim());
  const yearIdx = headers.indexOf('year');
  const roundIdx = headers.indexOf('round');
  const typeIdx = headers.indexOf('type');
  const examIdx = headers.indexOf('exam');
  const instituteIdx = headers.indexOf('institute');
  const programIdx = headers.indexOf('academicProgramName');
  const quotaIdx = headers.indexOf('quota');
  const seatTypeIdx = headers.indexOf('seatType');
  const genderIdx = headers.indexOf('gender');
  const openRankIdx = headers.indexOf('openRank');
  const closeRankIdx = headers.indexOf('closeRank');
  const marksIdx = headers.indexOf('marks');

  if (yearIdx === -1 || instituteIdx === -1) {
    return { error: 'Invalid CSV format. Missing required columns (year, institute).' };
  }

  // Pre-fetch all colleges to map institute names to collegeIds
  const allColleges = await prisma.college.findMany({
    select: { id: true, name: true }
  });
  const collegeMap = new Map();
  for (const c of allColleges) {
    collegeMap.set(c.name.toLowerCase().trim(), c.id);
  }

  const newRecords = [];
  const missingColleges = new Set<string>();

  for (let i = 1; i < lines.length; i++) {
    const vals = parseCsvLine(lines[i]);
    if (vals.length < headers.length) continue;

    const instituteName = vals[instituteIdx].trim();
    const collegeId = collegeMap.get(instituteName.toLowerCase());

    if (!collegeId) {
      missingColleges.add(instituteName);
      continue;
    }

    newRecords.push({
      year: parseInt(vals[yearIdx]) || new Date().getFullYear(),
      round: parseInt(vals[roundIdx]) || 1,
      type: (vals[typeIdx]?.trim() || 'OTHER') as any,
      exam: (vals[examIdx]?.trim() || 'MAINS') as any,
      collegeId,
      institute: instituteName,
      academicProgramName: vals[programIdx]?.trim() || '',
      quota: vals[quotaIdx]?.trim() || '',
      seatType: vals[seatTypeIdx]?.trim() || '',
      gender: vals[genderIdx]?.trim() || '',
      openRank: vals[openRankIdx] ? parseInt(vals[openRankIdx]) : null,
      closeRank: vals[closeRankIdx] ? parseInt(vals[closeRankIdx]) : null,
      marks: vals[marksIdx] ? parseInt(vals[marksIdx]) : null,
    });
  }

  if (newRecords.length > 0) {
    await prisma.orcr.createMany({
      data: newRecords,
      skipDuplicates: true,
    });
  }

  revalidatePath('/admin/orcrs');
  return { 
    success: `Imported ${newRecords.length} records.`,
    missingColleges: Array.from(missingColleges)
  };
}

export async function deleteImageAction(id: string) {
  await prisma.collegeImage.delete({ where: { id } });
  revalidatePath('/admin/images');
}

export async function deleteReviewAction(id: string) {
  await prisma.review.delete({ where: { id } });
  revalidatePath('/admin/reviews');
}
