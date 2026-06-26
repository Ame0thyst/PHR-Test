import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function POST(request) {
  try {
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Sesi tidak valid atau telah kedaluwarsa.' },
        { status: 401 }
      );
    }

    // Snapshots are uploaded during the active exam
    if (user.examStatus !== 'IN_PROGRESS') {
      return NextResponse.json(
        { success: false, message: 'Ujian tidak aktif, snapshot tidak dapat dikirim.' },
        { status: 400 }
      );
    }

    const { image } = await request.json();

    if (!image) {
      return NextResponse.json(
        { success: false, message: 'Data gambar kosong.' },
        { status: 400 }
      );
    }

    // Decode base64 image
    const base64Data = image.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');

    // Create unique file name
    const filename = `${user.id}-${Date.now()}.jpg`;
    
    // Path to save file locally in Next.js public directory
    const dirPath = path.join(process.cwd(), 'public/uploads/snapshots');
    const filePath = path.join(dirPath, filename);

    // Ensure directory exists
    fs.mkdirSync(dirPath, { recursive: true });
    
    // Save image to file system
    fs.writeFileSync(filePath, buffer);

    const relativePath = `/uploads/snapshots/${filename}`;

    // Log the webcam snapshot in database
    await prisma.webcamSnapshot.create({
      data: {
        userId: user.id,
        imagePath: relativePath,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Snapshot berhasil diunggah.',
      imagePath: relativePath,
    });
  } catch (error) {
    console.error('Upload snapshot error:', error);
    return NextResponse.json(
      { success: false, message: 'Terjadi kesalahan pada server.' },
      { status: 500 }
    );
  }
}
