const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

async function main() {
  console.log('Starting seeding...');

  // Seed Exams (Tipe Ujian)
  console.log('Seeding Exam configurations...');
  await prisma.exam.upsert({
    where: { code: 'PHR' },
    update: {},
    create: {
      code: 'PHR',
      name: 'Pertamina Hulu Rokan TPA',
      title: 'CBT Potensi Akademik',
      subtitle: 'Pertamina Hulu Rokan - Portal Try Out',
      instructionsTitle: 'Ketentuan Umum Ujian TPA Online',
      logoColors: 'bg-red-500,bg-emerald-500,bg-blue-500',
      passingGrade: 65,
      duration: 60,
      categories: 'Numerik,Penalaran,Spasial,Verbal,Office'
    }
  });

  await prisma.exam.upsert({
    where: { code: 'CPNS' },
    update: {},
    create: {
      code: 'CPNS',
      name: 'Seleksi SKD CPNS',
      title: 'CBT Seleksi SKD CPNS',
      subtitle: 'Kementerian BKN - Portal Try Out CAT',
      instructionsTitle: 'Ketentuan Umum Ujian Seleksi SKD CPNS',
      logoColors: 'bg-amber-500,bg-indigo-650,bg-slate-400',
      passingGrade: 65,
      duration: 90,
      categories: 'TWK,TIU,TKP'
    }
  });
  console.log('Exam configurations seeded successfully.');

  // 1. Seed Users (Admin & Participant)
  const adminEmail = 'admin@phr.co.id';
  const participantEmail = 'peserta@phr.co.id';

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      name: 'Administrator PHR',
      role: 'ADMIN',
    },
  });
  console.log(`Seeded admin user: ${adminEmail}`);

  await prisma.user.upsert({
    where: { email: participantEmail },
    update: { examType: 'PHR' },
    create: {
      email: participantEmail,
      name: 'Budi Santoso',
      role: 'PARTICIPANT',
      examStatus: 'NOT_STARTED',
      examType: 'PHR',
    },
  });
  console.log(`Seeded participant user (PHR): ${participantEmail}`);

  const cpnsEmail = 'cpns@phr.co.id';
  await prisma.user.upsert({
    where: { email: cpnsEmail },
    update: { examType: 'CPNS' },
    create: {
      email: cpnsEmail,
      name: 'Rian Wijaya',
      role: 'PARTICIPANT',
      examStatus: 'NOT_STARTED',
      examType: 'CPNS',
    },
  });
  console.log(`Seeded participant user (CPNS): ${cpnsEmail}`);

  // 2. Parse questions from soal-jawaban.html
  const htmlPath = path.join(__dirname, '../soal-jawaban.html');
  if (!fs.existsSync(htmlPath)) {
    console.error(`Error: soal-jawaban.html not found at ${htmlPath}`);
    process.exit(1);
  }

  const htmlContent = fs.readFileSync(htmlPath, 'utf8');
  
  // Find questions array
  const startKeyword = 'const questions = [';
  const startIdx = htmlContent.indexOf(startKeyword);
  if (startIdx === -1) {
    console.error('Error: Could not find "const questions = [" in HTML file');
    process.exit(1);
  }

  const endIdx = htmlContent.indexOf('];', startIdx);
  if (endIdx === -1) {
    console.error('Error: Could not find closing "];" for questions');
    process.exit(1);
  }

  // Extract array string
  const arrayStr = htmlContent.substring(startIdx + startKeyword.length - 1, endIdx + 1);

  // Evaluate the JavaScript array string safely
  let questions = [];
  try {
    // Evaluate it in a function context to parse the JS array syntax
    const parseFn = new Function(`return ${arrayStr};`);
    questions = parseFn();
  } catch (err) {
    console.error('Failed to parse questions array from HTML:', err);
    process.exit(1);
  }

  console.log(`Parsed ${questions.length} questions from HTML. Inserting into database...`);

  // Clear existing questions to avoid duplicate key issues on re-run
  await prisma.userAnswer.deleteMany({});
  await prisma.question.deleteMany({});

  // Insert questions
  for (const q of questions) {
    // Map category based on id range:
    // Numerik (1-20)
    // Penalaran (21-40)
    // Spasial (41-60)
    // Verbal (61-80)
    // Office (81-100)
    let category = 'Numerik';
    if (q.id >= 21 && q.id <= 40) {
      category = 'Penalaran';
    } else if (q.id >= 41 && q.id <= 60) {
      category = 'Spasial';
    } else if (q.id >= 61 && q.id <= 80) {
      category = 'Verbal';
    } else if (q.id >= 81 && q.id <= 100) {
      category = 'Office';
    }

    await prisma.question.create({
      data: {
        id: q.id,
        text: q.text,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation || '',
        category: category,
        examType: 'PHR',
      },
    });
  }

  // 3. Seed CPNS Dummy Questions
  console.log('Seeding dummy CPNS questions...');
  const cpnsQuestions = [
    {
      id: 201,
      text: 'Pancasila sebagai dasar negara Indonesia secara sah diresmikan pada sidang PPKI tanggal...',
      options: ['17 Agustus 1945', '18 Agustus 1945', '22 Juni 1945', '1 Juni 1945', '17 Agustus 1950'],
      correctIndex: 1,
      explanation: 'Pancasila secara sah ditetapkan sebagai dasar negara pada sidang PPKI tanggal 18 Agustus 1945 bersamaan dengan penetapan UUD 1945.',
      category: 'TWK'
    },
    {
      id: 202,
      text: 'Lambang rantai emas pada sila kedua Pancasila melambangkan...',
      options: [
        'Hubungan manusia yang saling membantu dan bersatu',
        'Persatuan nasional yang kokoh',
        'Keadilan sosial bagi rakyat',
        'Kerakyatan yang dipimpin oleh hikmat kebijaksanaan',
        'Ketuhanan Yang Maha Esa'
      ],
      correctIndex: 0,
      explanation: 'Sila kedua dilambangkan oleh rantai emas berbentuk lingkaran dan persegi yang saling mengait, melambangkan hubungan manusia yang setara dan bersatu.',
      category: 'TWK'
    },
    {
      id: 203,
      text: 'Salah satu unsur mutlak berdirinya suatu negara secara de facto adalah...',
      options: [
        'Pengakuan dari negara lain',
        'Keanggotaan Perserikatan Bangsa-Bangsa (PBB)',
        'Adanya wilayah, rakyat, dan pemerintah yang berdaulat',
        'Memiliki lagu kebangsaan resmi',
        'UUD tertulis'
      ],
      correctIndex: 2,
      explanation: 'Secara de facto (faktual), berdirinya negara mensyaratkan adanya rakyat, wilayah, dan pemerintahan yang berdaulat.',
      category: 'TWK'
    },
    {
      id: 204,
      text: 'Lembaga negara yang berwenang mengubah dan menetapkan UUD menurut pasal 3 UUD 1945 adalah...',
      options: ['Majelis Permusyawaratan Rakyat (MPR)', 'Dewan Perwakilan Rakyat (DPR)', 'Presiden', 'Mahkamah Konstitusi (MK)', 'Mahkamah Agung (MA)'],
      correctIndex: 0,
      explanation: 'Menurut Pasal 3 Ayat (1) UUD 1945, MPR berwenang mengubah dan menetapkan Undang-Undang Dasar.',
      category: 'TWK'
    },
    {
      id: 205,
      text: 'MOBIL : BENSIN = MANUSIA : ...',
      options: ['Air', 'Makanan', 'Oksigen', 'Tenaga', 'Istirahat'],
      correctIndex: 1,
      explanation: 'Mobil membutuhkan bensin sebagai sumber energi utama untuk bergerak, seperti halnya manusia membutuhkan makanan untuk mendapatkan energi.',
      category: 'TIU'
    },
    {
      id: 206,
      text: 'Deret angka: 3, 6, 12, 24, ... Berapakah angka berikutnya?',
      options: ['36', '42', '46', '48', '52'],
      correctIndex: 3,
      explanation: 'Setiap suku dikalikan 2: 3*2=6, 6*2=12, 12*2=24, 24*2=48.',
      category: 'TIU'
    },
    {
      id: 207,
      text: 'Jika p = 3 dan q = p + 2, maka nilai dari p^2 + q^2 adalah...',
      options: ['25', '28', '34', '36', '40'],
      correctIndex: 2,
      explanation: 'Diketahui p = 3. Maka q = 3 + 2 = 5. Nilai p^2 + q^2 = 3^2 + 5^2 = 9 + 25 = 34.',
      category: 'TIU'
    },
    {
      id: 208,
      text: 'Ketika menghadapi tumpukan pekerjaan baru di kantor saat jam pulang hampir tiba, tindakan yang paling profesional adalah...',
      options: [
        'Mengerjakan bagian penting terlebih dahulu dan menyelesaikannya dengan baik',
        'Meninggalkannya begitu saja dan mengerjakannya besok pagi',
        'Mengeluh kepada rekan kerja tentang ketidakadilan tugas',
        'Mengerjakannya dengan asal-asalan agar cepat pulang',
        'Meminta rekan kerja lain untuk menyelesaikannya'
      ],
      correctIndex: 0,
      explanation: 'Sikap profesional menuntut tanggung jawab menyelesaikan bagian krusial dengan baik dan menyusun rencana kerja terstruktur.',
      category: 'TKP'
    },
    {
      id: 209,
      text: 'Rekan kerja Anda secara tidak sengaja menghapus file penting milik tim. Sikap Anda adalah...',
      options: [
        'Marah dan menuntutnya bertanggung jawab sendiri',
        'Membantu mencarikan solusi pemulihan data bersama-sama tanpa menyalahkan',
        'Melaporkan kejadian tersebut secara berlebihan ke atasan agar dia ditegur',
        'Mengabaikannya karena itu bukan kesalahan Anda',
        'Menertawakan kecerobohannya di depan tim'
      ],
      correctIndex: 1,
      explanation: 'Kerjasama tim dan penyelesaian masalah secara konstruktif adalah cerminan dari kematangan orientasi pelayanan dan jejaring kerja.',
      category: 'TKP'
    },
    {
      id: 210,
      text: 'Apabila ada warga yang mengeluhkan pelayanan di unit kerja Anda yang dirasa lambat, apa yang akan Anda lakukan?',
      options: [
        'Mendengarkan keluhan dengan sopan dan segera memperbaiki proses pelayanan',
        'Membalas dengan ketus karena merasa sudah bekerja keras',
        'Meminta mereka untuk mencari loket pelayanan yang lain',
        'Mengabaikan keluhan tersebut karena sudah biasa',
        'Mendiamkannya saja'
      ],
      correctIndex: 0,
      explanation: 'Mendengarkan kritik dengan santun dan berupaya meningkatkan kualitas kinerja merupakan sikap orientasi pelayanan publik yang prima.',
      category: 'TKP'
    }
  ];

  for (const q of cpnsQuestions) {
    await prisma.question.create({
      data: {
        id: q.id,
        text: q.text,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation || '',
        category: q.category,
        examType: 'CPNS',
      },
    });
  }

  console.log('Seeding questions completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
