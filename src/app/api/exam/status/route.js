import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import { calculateScore } from '@/lib/scoring';
import { sendExamResultEmail } from '@/lib/email';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Sesi tidak valid atau telah kedaluwarsa.' },
        { status: 401 }
      );
    }

    if (user.role === 'ADMIN') {
      return NextResponse.json({
        success: true,
        role: 'ADMIN',
        user: { id: user.id, email: user.email, name: user.name },
      });
    }

    // Participant logic
    const dbExam = await prisma.exam.findUnique({
      where: { code: user.examType }
    });

    let examConfig = null;
    if (dbExam) {
      const catsArray = dbExam.categories ? dbExam.categories.split(',').map(c => c.trim()).filter(Boolean) : [];
      const categories = {};
      catsArray.forEach(cat => {
        let label = cat.substring(0, 4).toUpperCase();
        let fullName = cat;
        let weight = 1.0;

        if (cat === 'Numerik') { label = 'NUM'; fullName = 'Numerik'; weight = 1.5; }
        else if (cat === 'Penalaran') { label = 'LOG'; fullName = 'Penalaran Logis'; weight = 1.5; }
        else if (cat === 'Spasial') { label = 'SPAS'; fullName = 'Spasial / Ruang'; weight = 1.0; }
        else if (cat === 'Verbal') { label = 'VERB'; fullName = 'Verbal & Inggris'; weight = 1.0; }
        else if (cat === 'Office') { label = 'OFF'; fullName = 'Ms. Office & Email'; weight = 1.0; }
        else if (cat === 'TWK') { label = 'TWK'; fullName = 'Tes Wawasan Kebangsaan'; weight = 1.0; }
        else if (cat === 'TIU') { label = 'TIU'; fullName = 'Tes Inteligensia Umum'; weight = 1.0; }
        else if (cat === 'TKP') { label = 'TKP'; fullName = 'Tes Karakteristik Pribadi'; weight = 1.0; }

        categories[cat] = { label, fullName, weight };
      });

      let logoColors = ["bg-red-500", "bg-emerald-500", "bg-blue-500"];
      if (dbExam.logoColors) {
        logoColors = dbExam.logoColors.split(',').map(c => c.trim()).filter(Boolean);
      }

      examConfig = {
        title: dbExam.title || `CBT ${dbExam.name}`,
        subtitle: dbExam.subtitle || `${dbExam.name} - Portal Try Out`,
        instructionsTitle: dbExam.instructionsTitle || `Ketentuan Umum Ujian ${dbExam.name}`,
        logoColors,
        passingGrade: dbExam.passingGrade || 65.0,
        durationText: `${dbExam.duration} menit`,
        categories,
        defaultCategory: catsArray[0] || 'Umum',
      };
    }

    if (user.examStatus === 'NOT_STARTED') {
      return NextResponse.json({
        success: true,
        examStatus: 'NOT_STARTED',
        examType: user.examType,
        user: { id: user.id, email: user.email, name: user.name },
        examConfig,
      });
    }

    const now = new Date();

    if (user.examStatus === 'IN_PROGRESS') {
      const remainingSeconds = Math.max(
        0,
        Math.floor((user.examEndDate.getTime() - now.getTime()) / 1000)
      );

      // Auto-submit if time is up!
      if (remainingSeconds <= 0) {
        console.log(`Auto-submitting exam for user ${user.email} because time is up.`);

        // Fetch all questions and user answers
        const questions = await prisma.question.findMany({
          where: { examType: user.examType },
          orderBy: { id: 'asc' },
        });

        const userAnswers = await prisma.userAnswer.findMany({
          where: { userId: user.id },
        });

        // Compute scores
        const scoreDetails = calculateScore(questions, userAnswers);

        // Update database status
        await prisma.user.update({
          where: { id: user.id },
          data: {
            examStatus: 'COMPLETED',
            finalScore: scoreDetails.finalScore,
          },
        });

        // Send email (runs in background asynchronously, won't block response)
        sendExamResultEmail({
          email: user.email,
          name: user.name,
          score: scoreDetails.finalScore,
          details: scoreDetails,
        }).catch((err) => console.error('Failed to send auto-submit email:', err));

        return NextResponse.json({
          success: true,
          examStatus: 'COMPLETED',
          finalScore: scoreDetails.finalScore,
          completedReason: 'time_up',
          examConfig,
        });
      }

      // If exam is still running, fetch questions securely (WITHOUT correctIndex and explanation)
      const questions = await prisma.question.findMany({
        where: { examType: user.examType },
        select: {
          id: true,
          text: true,
          options: true,
          category: true,
        },
        orderBy: { id: 'asc' },
      });

      // Fetch saved answers
      const savedAnswersList = await prisma.userAnswer.findMany({
        where: { userId: user.id },
      });

      // Format answers as key-value map: { questionId: selectedIndex }
      const answers = {};
      savedAnswersList.forEach((ans) => {
        answers[ans.questionId] = ans.selectedIndex;
      });

      return NextResponse.json({
        success: true,
        examStatus: 'IN_PROGRESS',
        examType: user.examType,
        user: { id: user.id, email: user.email, name: user.name },
        questions,
        answers,
        remainingSeconds,
        examConfig,
      });
    }

    if (user.examStatus === 'COMPLETED') {
      // Return full questions (including correctIndex and explanation for review) and answers
      const questions = await prisma.question.findMany({
        where: { examType: user.examType },
        orderBy: { id: 'asc' },
      });

      const savedAnswersList = await prisma.userAnswer.findMany({
        where: { userId: user.id },
      });

      const answers = {};
      savedAnswersList.forEach((ans) => {
        answers[ans.questionId] = ans.selectedIndex;
      });

      // Calculate score breakdown to show detailed charts on results page
      const scoreDetails = calculateScore(questions, savedAnswersList);

      return NextResponse.json({
        success: true,
        examStatus: 'COMPLETED',
        examType: user.examType,
        user: { id: user.id, email: user.email, name: user.name },
        questions,
        answers,
        finalScore: user.finalScore,
        scoreDetails,
        examConfig,
      });
    }

    return NextResponse.json(
      { success: false, message: 'Status ujian tidak dikenal.' },
      { status: 500 }
    );
  } catch (error) {
    console.error('Get exam status error:', error);
    return NextResponse.json(
      { success: false, message: 'Terjadi kesalahan pada server.' },
      { status: 500 }
    );
  }
}
