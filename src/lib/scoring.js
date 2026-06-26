/**
 * Calculates the score based on the PRD rules:
 * - Numerik (1-20): 1.5 pts
 * - Penalaran (21-40): 1.5 pts
 * - Spasial (41-60): 1.0 pts
 * - Verbal (61-80): 1.0 pts
 * - Office (81-100): 1.0 pts
 * Max Raw Score: 120 pts
 * Converted to Scale 100: (raw / 120) * 100
 * Passing Grade: 65/100
 */
export function calculateScore(questions, userAnswers) {
  let correctCount = 0;
  let wrongCount = 0;
  let emptyCount = 0;
  let rawScore = 0;

  // Track breakdown dynamically
  const categoryStats = {};
  
  // Set default weights based on category name
  const weights = {
    Numerik: 1.5,
    Penalaran: 1.5,
    Spasial: 1.0,
    Verbal: 1.0,
    Office: 1.0,
    TWK: 1.0,
    TIU: 1.0,
    TKP: 1.0
  };

  // Build category stats dynamically based on the actual questions in the exam
  questions.forEach((q) => {
    const cat = q.category;
    if (!categoryStats[cat]) {
      categoryStats[cat] = { correct: 0, total: 0, weight: weights[cat] || 1.0 };
    }
    categoryStats[cat].total++;
  });

  const answersMap = new Map();
  userAnswers.forEach((ans) => {
    answersMap.set(ans.questionId, ans.selectedIndex);
  });

  questions.forEach((q) => {
    const userSelected = answersMap.get(q.id);
    const cat = q.category;

    if (userSelected === undefined || userSelected === null) {
      emptyCount++;
    } else if (userSelected === q.correctIndex) {
      correctCount++;
      const weight = categoryStats[cat]?.weight || 1.0;
      rawScore += weight;
      if (categoryStats[cat]) {
        categoryStats[cat].correct++;
      }
    } else {
      wrongCount++;
    }
  });

  // Calculate dynamic max raw score
  let maxRawScore = 0;
  Object.values(categoryStats).forEach((stats) => {
    maxRawScore += stats.total * stats.weight;
  });

  if (maxRawScore === 0) maxRawScore = 1;

  const finalScore = parseFloat(((rawScore / maxRawScore) * 100).toFixed(2));
  const isPassed = finalScore >= 65;

  return {
    correctCount,
    wrongCount,
    emptyCount,
    rawScore,
    finalScore,
    isPassed,
    categoryStats,
  };
}
