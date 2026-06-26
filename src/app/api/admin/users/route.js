import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const adminUser = await getSessionUser();
    if (!adminUser || adminUser.role !== 'ADMIN') {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 403 });
    }

    const users = await prisma.user.findMany({
      orderBy: { id: 'asc' },
    });

    return NextResponse.json({ success: true, users });
  } catch (error) {
    console.error('Fetch users error:', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const adminUser = await getSessionUser();
    if (!adminUser || adminUser.role !== 'ADMIN') {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 403 });
    }

    const { email, name, role, examType } = await request.json();

    if (!email || !name) {
      return NextResponse.json(
        { success: false, message: 'Email dan nama wajib diisi.' },
        { status: 400 }
      );
    }

    const cleanedEmail = email.trim().toLowerCase();

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: cleanedEmail },
    });

    if (existingUser) {
      return NextResponse.json(
        { success: false, message: 'User dengan email tersebut sudah terdaftar.' },
        { status: 400 }
      );
    }

    const newUser = await prisma.user.create({
      data: {
        email: cleanedEmail,
        name: name.trim(),
        role: role || 'PARTICIPANT',
        examType: examType || 'PHR',
      },
    });

    return NextResponse.json({
      success: true,
      message: 'User berhasil ditambahkan.',
      user: newUser,
    });
  } catch (error) {
    console.error('Create user error:', error);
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
    const userIdStr = searchParams.get('id');

    if (!userIdStr) {
      return NextResponse.json({ success: false, message: 'ID wajib disertakan.' }, { status: 400 });
    }

    const userId = parseInt(userIdStr, 10);
    if (isNaN(userId)) {
      return NextResponse.json({ success: false, message: 'ID tidak valid.' }, { status: 400 });
    }

    // Cannot delete yourself
    if (userId === adminUser.id) {
      return NextResponse.json(
        { success: false, message: 'Anda tidak dapat menghapus akun Anda sendiri.' },
        { status: 400 }
      );
    }

    await prisma.user.delete({
      where: { id: userId },
    });

    return NextResponse.json({
      success: true,
      message: 'User berhasil dihapus.',
    });
  } catch (error) {
    console.error('Delete user error:', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}

// Support Resetting a candidate's status so they can retake the test
export async function PUT(request) {
  try {
    const adminUser = await getSessionUser();
    if (!adminUser || adminUser.role !== 'ADMIN') {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 403 });
    }

    const { userId } = await request.json();

    if (!userId) {
      return NextResponse.json({ success: false, message: 'ID wajib disertakan.' }, { status: 400 });
    }

    const uId = parseInt(userId, 10);
    if (isNaN(uId)) {
      return NextResponse.json({ success: false, message: 'ID tidak valid.' }, { status: 400 });
    }

    // Reset participant's exam
    await prisma.userAnswer.deleteMany({
      where: { userId: uId },
    });
    await prisma.webcamSnapshot.deleteMany({
      where: { userId: uId },
    });

    const updatedUser = await prisma.user.update({
      where: { id: uId },
      data: {
        examStatus: 'NOT_STARTED',
        examStartDate: null,
        examEndDate: null,
        tabViolations: 0,
        finalScore: null,
        sessionToken: null,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Ujian peserta berhasil di-reset.',
      user: updatedUser,
    });
  } catch (error) {
    console.error('Reset user error:', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
