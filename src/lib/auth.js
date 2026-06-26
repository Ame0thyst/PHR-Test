import { cookies } from 'next/headers';
import { prisma } from './prisma';

export async function getSessionUser() {
  const cookieStore = await cookies();
  const userIdStr = cookieStore.get('userId')?.value;
  const sessionToken = cookieStore.get('sessionToken')?.value;

  if (!userIdStr || !sessionToken) {
    return null;
  }

  const userId = parseInt(userIdStr, 10);
  if (isNaN(userId)) return null;

  // Retrieve user from database
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) return null;

  // Multiple Login Prevention check:
  // If the session token in the cookie doesn't match the one in the DB,
  // it means another device logged in and generated a new token.
  if (user.sessionToken !== sessionToken) {
    return null;
  }

  return user;
}
