import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function POST() {
  try {
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Sesi tidak valid.' },
        { status: 401 }
      );
    }

    if (user.examStatus !== 'IN_PROGRESS') {
      return NextResponse.json(
        { success: false, message: 'Ujian tidak sedang berjalan.' },
        { status: 400 }
      );
    }

    // Increment tab violations in database
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        tabViolations: {
          increment: 1,
        },
      },
    });

    return NextResponse.json({
      success: true,
      tabViolations: updatedUser.tabViolations,
      message: 'Pelanggaran tab dicatat.',
    });
  } catch (error) {
    console.error('Log violation error:', error);
    return NextResponse.json(
      { success: false, message: 'Terjadi kesalahan pada server.' },
      { status: 500 }
    );
  }
}
