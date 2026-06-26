import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function POST() {
  try {
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Sesi tidak valid atau telah kedaluwarsa.' },
        { status: 401 }
      );
    }

    if (user.role !== 'PARTICIPANT') {
      return NextResponse.json(
        { success: false, message: 'Hanya peserta yang dapat memulai ujian.' },
        { status: 403 }
      );
    }

    if (user.examStatus === 'COMPLETED') {
      return NextResponse.json(
        { success: false, message: 'Anda telah menyelesaikan ujian ini.' },
        { status: 400 }
      );
    }

    // If already in progress, just return success
    if (user.examStatus === 'IN_PROGRESS') {
      return NextResponse.json({
        success: true,
        message: 'Ujian sudah sedang berlangsung.',
        examEndDate: user.examEndDate,
      });
    }

    // Set exam start and end time dynamically from Exam config in database
    const examConfig = await prisma.exam.findUnique({
      where: { code: user.examType },
    });
    const durationMinutes = examConfig ? examConfig.duration : 60;
    const examStartDate = new Date();
    const examEndDate = new Date(examStartDate.getTime() + durationMinutes * 60 * 1000);

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        examStatus: 'IN_PROGRESS',
        examStartDate,
        examEndDate,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Ujian dimulai.',
      examEndDate: updatedUser.examEndDate,
    });
  } catch (error) {
    console.error('Start exam error:', error);
    return NextResponse.json(
      { success: false, message: 'Terjadi kesalahan pada server.' },
      { status: 500 }
    );
  }
}
