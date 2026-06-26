import { Resend } from 'resend';

// Initialize Resend with the API key from environment variables
const resendApiKey = process.env.RESEND_API_KEY;
const resend = resendApiKey ? new Resend(resendApiKey) : null;

export async function sendExamResultEmail({ email, name, score, details }) {
  const subject = `Hasil Try Out CBT TPA Magang PHR - ${name}`;
  
  const statusLabel = score >= 65 ? 'LULUS (Passing Grade >= 65)' : 'BELUM LULUS (Passing Grade < 65)';
  const statusColor = score >= 65 ? '#1b5e20' : '#b71c1c';

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #d9e2f3; border-radius: 10px; background-color: #fafdff;">
      <h2 style="color: #0056b3; border-bottom: 2px solid #0056b3; padding-bottom: 10px;">Hasil Try Out CBT TPA Magang Pertamina Hulu Rokan (PHR)</h2>
      <p>Halo <strong>${name}</strong>,</p>
      <p>Terima kasih telah mengikuti simulasi Try Out Tes Potensi Akademik (TPA) Seleksi Magang PHR. Berikut adalah rincian hasil ujian Anda:</p>
      
      <div style="background-color: #f3f6fb; padding: 15px; border-radius: 8px; margin: 20px 0; text-align: center;">
        <span style="font-size: 14px; color: #555; display: block; margin-bottom: 5px;">Skor Akhir Anda</span>
        <span style="font-size: 48px; font-weight: bold; color: #0056b3; display: block;">${score} <span style="font-size: 20px; font-weight: normal; color: #777;">/ 100</span></span>
        <span style="display: inline-block; padding: 5px 15px; border-radius: 20px; background-color: ${score >= 65 ? '#c8e6c9' : '#ffcdd2'}; color: ${statusColor}; font-weight: bold; font-size: 14px; margin-top: 10px;">
          ${statusLabel}
        </span>
      </div>

      <h3>Statistik Pengerjaan:</h3>
      <ul>
        <li><strong>Jawaban Benar:</strong> ${details.correctCount}</li>
        <li><strong>Jawaban Salah:</strong> ${details.wrongCount}</li>
        <li><strong>Jawaban Kosong:</strong> ${details.emptyCount}</li>
      </ul>

      <h3>Breakdown Per Kategori:</h3>
      <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
        <thead>
          <tr style="background-color: #e5edf8; text-align: left;">
            <th style="padding: 8px; border: 1px solid #d9e2f3;">Kategori</th>
            <th style="padding: 8px; border: 1px solid #d9e2f3; text-align: center;">Jumlah Benar</th>
            <th style="padding: 8px; border: 1px solid #d9e2f3; text-align: center;">Persentase</th>
          </tr>
        </thead>
        <tbody>
          ${Object.entries(details.categoryStats).map(([cat, stats]) => {
            const pct = Math.round((stats.correct / stats.total) * 100);
            return `
              <tr>
                <td style="padding: 8px; border: 1px solid #d9e2f3;"><strong>${cat}</strong></td>
                <td style="padding: 8px; border: 1px solid #d9e2f3; text-align: center;">${stats.correct} / ${stats.total}</td>
                <td style="padding: 8px; border: 1px solid #d9e2f3; text-align: center;">${pct}%</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>

      <p style="margin-top: 25px;">Hasil ini dapat dijadikan acuan belajar Anda sebelum menghadapi ujian seleksi yang sesungguhnya.</p>
      
      <hr style="border: 0; border-top: 1px solid #d9e2f3; margin: 25px 0;" />
      <p style="font-size: 11px; color: #777; text-align: center;">Email ini dikirim secara otomatis oleh Sistem CBT TPA PHR.</p>
    </div>
  `;

  if (resend) {
    try {
      const data = await resend.emails.send({
        from: 'PHR Try Out CBT <noreply@resend.dev>', // Resend sandbox default from address
        to: email,
        subject: subject,
        html: html,
      });
      console.log(`Email successfully sent to ${email} via Resend. Email ID:`, data.id);
      return { success: true, emailId: data.id };
    } catch (error) {
      console.error('Failed to send email via Resend:', error);
      return { success: false, error: error.message };
    }
  } else {
    // Fallback: log to console if Resend key is not set
    console.log('--- EMAIL SIMULATION (RESEND_API_KEY is not set) ---');
    console.log('To:', email);
    console.log('Subject:', subject);
    console.log('Content:\n', html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim());
    console.log('----------------------------------------------------');
    return { success: true, simulated: true };
  }
}
