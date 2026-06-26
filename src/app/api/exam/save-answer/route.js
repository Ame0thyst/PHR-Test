import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Sesi tidak valid atau telah kedaluwarsa.' },
        { status: 401 }
      );
    }

    if (user.examStatus !== 'IN_PROGRESS') {
      return NextResponse.json(
        { success: false, message: 'Ujian tidak sedang aktif.' },
        { status: 400 }
      );
    }

    const now = new Date();
    if (now > user.examEndDate) {
      return NextResponse.json(
        { success: false, message: 'Waktu ujian telah habis.' },
        { status: 400 }
      );
    }

    const { questionId, selectedIndex } = await request.json();

    if (questionId === undefined || selectedIndex === undefined) {
      return NextResponse.json(
        { success: false, message: 'Data tidak lengkap.' },
        { status: 400 }
      );
    }

    const qId = parseInt(questionId, 10);
    const selIdx = parseInt(selectedIndex, 10);

    if (isNaN(qId) || isNaN(selIdx)) {
      return NextResponse.json(
        { success: false, message: 'Format data tidak valid.' },
        { status: 400 }
      );
    }

    // Verify question exists
    const question = await prisma.question.findUnique({
      where: { id: qId },
    });

    if (!question) {
      return NextResponse.json(
        { success: false, message: 'Soal tidak ditemukan.' },
        { status: 404 }
      );
    }

    // Upsert the answer
    await prisma.userAnswer.upsert({
      where: {
        userId_questionId: {
          userId: user.id,
          questionId: qId,
        },
      },
      update: {
        selectedIndex: selIdx,
        savedAt: now,
      },
      create: {
        userId: user.id,
        questionId: qId,
        selectedIndex: selIdx,
        savedAt: now,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Jawaban berhasil disimpan.',
    });
  } catch (error) {
    console.error('Save answer error:', error);
    return NextResponse.json(
      { success: false, message: 'Terjadi kesalahan pada server.' },
      { status: 500 }
    );
  }
}
