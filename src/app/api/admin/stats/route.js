import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const adminUser = await getSessionUser();

    if (!adminUser || adminUser.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, message: 'Akses ditolak. Hanya untuk administrator.' },
        { status: 403 }
      );
    }

    const participants = await prisma.user.findMany({
      where: { role: 'PARTICIPANT' },
      select: {
        id: true,
        name: true,
        email: true,
        examStatus: true,
        examStartDate: true,
        examEndDate: true,
        tabViolations: true,
        finalScore: true,
        examType: true,
        _count: {
          select: { answers: true },
        },
      },
      orderBy: { name: 'asc' },
    });

    // Fetch recent webcam snapshots
    const snapshots = await prisma.webcamSnapshot.findMany({
      take: 20,
      orderBy: { capturedAt: 'desc' },
      include: {
        user: {
          select: { name: true, email: true },
        },
      },
    });

    // Count statistics
    const stats = {
      total: participants.length,
      notStarted: participants.filter((p) => p.examStatus === 'NOT_STARTED').length,
      inProgress: participants.filter((p) => p.examStatus === 'IN_PROGRESS').length,
      completed: participants.filter((p) => p.examStatus === 'COMPLETED').length,
    };

    // Fetch question counts per examType
    const questionGrouped = await prisma.question.groupBy({
      by: ['examType'],
      _count: {
        id: true,
      },
    });

    const questionCounts = {};
    questionGrouped.forEach((group) => {
      questionCounts[group.examType] = group._count.id;
    });

    return NextResponse.json({
      success: true,
      stats,
      participants: participants.map((p) => ({
        id: p.id,
        name: p.name,
        email: p.email,
        examStatus: p.examStatus,
        examStartDate: p.examStartDate,
        examEndDate: p.examEndDate,
        tabViolations: p.tabViolations,
        finalScore: p.finalScore,
        examType: p.examType,
        answeredCount: p._count.answers,
      })),
      snapshots,
      questionCounts,
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    return NextResponse.json(
      { success: false, message: 'Terjadi kesalahan pada server.' },
      { status: 500 }
    );
  }
}
