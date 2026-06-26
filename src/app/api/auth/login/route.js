import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import crypto from 'crypto';

export async function POST(request) {
  try {
    const { email } = await request.json();

    if (!email || !email.trim()) {
      return NextResponse.json(
        { success: false, message: 'Email wajib diisi.' },
        { status: 400 }
      );
    }

    const cleanedEmail = email.trim().toLowerCase();

    // Find the user
    const user = await prisma.user.findUnique({
      where: { email: cleanedEmail },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Email tidak terdaftar sebagai peserta atau admin.' },
        { status: 404 }
      );
    }

    // Generate new session token for Multiple Login Prevention
    const sessionToken = crypto.randomUUID();

    // Update session token in DB
    await prisma.user.update({
      where: { id: user.id },
      data: { sessionToken },
    });

    // Create response
    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        examStatus: user.examStatus,
      },
    });

    // Set cookies for session token and user ID
    response.cookies.set('sessionToken', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24, // 24 hours
    });

    response.cookies.set('userId', user.id.toString(), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24, // 24 hours
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { success: false, message: 'Terjadi kesalahan pada server.' },
      { status: 500 }
    );
  }
}
