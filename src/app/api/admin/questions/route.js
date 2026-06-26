import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const adminUser = await getSessionUser();
    if (!adminUser || adminUser.role !== 'ADMIN') {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 403 });
    }

    const questions = await prisma.question.findMany({
      orderBy: { id: 'asc' },
    });

    return NextResponse.json({ success: true, questions });
  } catch (error) {
    console.error('Fetch questions error:', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const adminUser = await getSessionUser();
    if (!adminUser || adminUser.role !== 'ADMIN') {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 403 });
    }

    const body = await request.json();

    // Check if it's bulk import
    if (body.questions && Array.isArray(body.questions)) {
      const { questions } = body;
      console.log(`Bulk importing ${questions.length} questions.`);

      // Verify and sanitize questions
      const errors = [];
      const sanitized = [];

      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        if (!q.text || !q.options || !Array.isArray(q.options) || q.options.length < 2 || q.correctIndex === undefined) {
          errors.push(`Baris ${i + 1}: Data soal tidak valid.`);
          continue;
        }

        const correctIdx = parseInt(q.correctIndex, 10);
        if (isNaN(correctIdx) || correctIdx < 0 || correctIdx >= q.options.length) {
          errors.push(`Baris ${i + 1}: correctIndex tidak valid.`);
          continue;
        }

        // Map category
        let category = q.category || 'Numerik';
        
        sanitized.push({
          text: q.text.trim(),
          options: q.options,
          correctIndex: correctIdx,
          explanation: q.explanation ? q.explanation.trim() : '',
          category: category,
          examType: q.examType || 'PHR',
        });
      }

      if (errors.length > 0) {
        return NextResponse.json({
          success: false,
          message: 'Beberapa baris data gagal divalidasi.',
          errors,
        }, { status: 400 });
      }

      // Add to database
      // Using transaction or loop
      await prisma.$transaction(
        sanitized.map((q) =>
          prisma.question.create({
            data: q,
          })
        )
      );

      return NextResponse.json({
        success: true,
        message: `${sanitized.length} soal berhasil di-import massal.`,
      });
    }

    // Single question creation
    const { text, options, correctIndex, explanation, category, examType } = body;

    if (!text || !options || !Array.isArray(options) || correctIndex === undefined || !category) {
      return NextResponse.json(
        { success: false, message: 'Data soal tidak lengkap.' },
        { status: 400 }
      );
    }

    const correctIdx = parseInt(correctIndex, 10);
    if (isNaN(correctIdx) || correctIdx < 0 || correctIdx >= options.length) {
      return NextResponse.json(
        { success: false, message: 'Kunci jawaban tidak valid.' },
        { status: 400 }
      );
    }

    const newQuestion = await prisma.question.create({
      data: {
        text: text.trim(),
        options: options,
        correctIndex: correctIdx,
        explanation: explanation ? explanation.trim() : '',
        category: category,
        examType: examType || 'PHR',
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Soal berhasil ditambahkan.',
      question: newQuestion,
    });
  } catch (error) {
    console.error('Create question error:', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const adminUser = await getSessionUser();
    if (!adminUser || adminUser.role !== 'ADMIN') {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 403 });
    }

    const { id, text, options, correctIndex, explanation, category, examType } = await request.json();

    if (!id || !text || !options || !Array.isArray(options) || correctIndex === undefined || !category) {
      return NextResponse.json(
        { success: false, message: 'Data soal tidak lengkap.' },
        { status: 400 }
      );
    }

    const qId = parseInt(id, 10);
    const correctIdx = parseInt(correctIndex, 10);

    if (isNaN(qId) || isNaN(correctIdx) || correctIdx < 0 || correctIdx >= options.length) {
      return NextResponse.json(
        { success: false, message: 'Input tidak valid.' },
        { status: 400 }
      );
    }

    const updatedQuestion = await prisma.question.update({
      where: { id: qId },
      data: {
        text: text.trim(),
        options,
        correctIndex: correctIdx,
        explanation: explanation ? explanation.trim() : '',
        category,
        examType: examType || 'PHR',
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Soal berhasil diperbarui.',
      question: updatedQuestion,
    });
  } catch (error) {
    console.error('Update question error:', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const adminUser = await getSessionUser();
    if (!adminUser || adminUser.role !== 'ADMIN') {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const idStr = searchParams.get('id');

    if (!idStr) {
      return NextResponse.json({ success: false, message: 'ID wajib disertakan.' }, { status: 400 });
    }

    const qId = parseInt(idStr, 10);
    if (isNaN(qId)) {
      return NextResponse.json({ success: false, message: 'ID tidak valid.' }, { status: 400 });
    }

    await prisma.question.delete({
      where: { id: qId },
    });

    return NextResponse.json({
      success: true,
      message: 'Soal berhasil dihapus.',
    });
  } catch (error) {
    console.error('Delete question error:', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
