import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const adminUser = await getSessionUser();
    if (!adminUser || adminUser.role !== 'ADMIN') {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 403 });
    }

    const exams = await prisma.exam.findMany({
      orderBy: { id: 'asc' },
    });

    return NextResponse.json({ success: true, exams });
  } catch (error) {
    console.error('Fetch exams error:', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const adminUser = await getSessionUser();
    if (!adminUser || adminUser.role !== 'ADMIN') {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 403 });
    }

    const { 
      code, 
      name, 
      duration, 
      passingGrade, 
      categories, 
      title, 
      subtitle, 
      logoColors, 
      instructionsTitle 
    } = await request.json();

    if (!code || !name || !categories) {
      return NextResponse.json(
        { success: false, message: 'Kode, nama ujian, dan kategori subtes wajib diisi.' },
        { status: 400 }
      );
    }

    const uppercaseCode = code.trim().toUpperCase();

    // Check duplicate
    const existing = await prisma.exam.findUnique({
      where: { code: uppercaseCode },
    });

    if (existing) {
      return NextResponse.json(
        { success: false, message: `Kode ujian "${uppercaseCode}" sudah terdaftar.` },
        { status: 400 }
      );
    }

    const newExam = await prisma.exam.create({
      data: {
        code: uppercaseCode,
        name: name.trim(),
        duration: parseInt(duration, 10) || 60,
        passingGrade: parseFloat(passingGrade) || 65.0,
        categories: categories.trim(),
        title: title ? title.trim() : null,
        subtitle: subtitle ? subtitle.trim() : null,
        logoColors: logoColors ? logoColors.trim() : null,
        instructionsTitle: instructionsTitle ? instructionsTitle.trim() : null,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Jenis ujian berhasil ditambahkan.',
      exam: newExam,
    });
  } catch (error) {
    console.error('Create exam error:', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
