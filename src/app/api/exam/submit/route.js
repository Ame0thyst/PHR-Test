import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import { calculateScore } from '@/lib/scoring';
import { sendExamResultEmail } from '@/lib/email';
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
        { success: false, message: 'Hanya peserta yang dapat men-submit ujian.' },
        { status: 403 }
      );
    }

    if (user.examStatus === 'COMPLETED') {
      return NextResponse.json(
        { success: false, message: 'Anda sudah mengirimkan ujian sebelumnya.' },
        { status: 400 }
      );
    }

    // Fetch all questions and user answers to perform final calculations
    const questions = await prisma.question.findMany({
      orderBy: { id: 'asc' },
    });

    const userAnswers = await prisma.userAnswer.findMany({
      where: { userId: user.id },
    });

    // Compute the score using weighted algorithm
    const scoreDetails = calculateScore(questions, userAnswers);

    // Save final status and score to database
    await prisma.user.update({
      where: { id: user.id },
      data: {
        examStatus: 'COMPLETED',
        finalScore: scoreDetails.finalScore,
      },
    });

    // Send email with details asynchronously
    sendExamResultEmail({
      email: user.email,
      name: user.name,
      score: scoreDetails.finalScore,
      details: scoreDetails,
    }).catch((err) => console.error('Failed to send submit email:', err));

    return NextResponse.json({
      success: true,
      message: 'Ujian berhasil disubmit.',
      finalScore: scoreDetails.finalScore,
    });
  } catch (error) {
    console.error('Submit exam error:', error);
    return NextResponse.json(
      { success: false, message: 'Terjadi kesalahan pada server.' },
      { status: 500 }
    );
  }
}
