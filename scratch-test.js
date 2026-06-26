const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    console.log('Testing prisma user creation...');
    const user = await prisma.user.create({
      data: {
        email: 'test_create_' + Date.now() + '@phr.co.id',
        name: 'Test Create User',
        role: 'PARTICIPANT',
        examType: 'PHR'
      }
    });
    console.log('Successfully created user:', user);
    
    // Clean up
    await prisma.user.delete({
      where: { id: user.id }
    });
    console.log('Successfully deleted test user.');
  } catch (err) {
    console.error('Error during user creation:', err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
