import { NextResponse } from 'next/server';

export async function POST() {
  const response = NextResponse.json({
    success: true,
    message: 'Logout berhasil.',
  });

  // Delete cookies
  response.cookies.set('sessionToken', '', { maxAge: 0, path: '/' });
  response.cookies.set('userId', '', { maxAge: 0, path: '/' });

  return response;
}
