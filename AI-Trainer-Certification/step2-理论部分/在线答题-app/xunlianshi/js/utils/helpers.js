// Helper utility functions
const Helpers = {
  // Shuffle array using Fisher-Yates algorithm
  shuffle(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  },

  // Random selection from array
  randomSelect(array, count) {
    if (count >= array.length) {
      return [...array];
    }
    const shuffled = this.shuffle(array);
    return shuffled.slice(0, count);
  },

  // Check if arrays are equal (for multiple choice answers)
  arraysEqual(arr1, arr2) {
    if (!arr1 || !arr2) return false;
    if (arr1.length !== arr2.length) return false;
    const sorted1 = [...arr1].sort();
    const sorted2 = [...arr2].sort();
    return sorted1.every((val, idx) => val === sorted2[idx]);
  },

  // Format question type display
  formatQuestionType(type) {
    const typeMap = {
      'boolean': '判断题',
      'single': '单选题',
      'multiple': '多选题'
    };
    return typeMap[type] || type;
  },

  // Get question score based on type
  getQuestionScore(type) {
    const scoreMap = {
      'boolean': 0.5,
      'single': 0.5,
      'multiple': 1.0
    };
    return scoreMap[type] || 0;
  },

  // Format score with 2 decimal places
  formatScore(score) {
    return score.toFixed(1);
  },

  // Calculate percentage
  calculatePercentage(correct, total) {
    if (total === 0) return 0;
    return ((correct / total) * 100).toFixed(1);
  },

  // Check if passed (60 points or more)
  isPassed(score) {
    return score >= 60;
  },

  // Format time duration (milliseconds to MM:SS)
  formatDuration(milliseconds) {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  },

  // Get question type statistics
  getTypeStats(questions, answers) {
    const stats = {
      boolean: { total: 0, correct: 0 },
      single: { total: 0, correct: 0 },
      multiple: { total: 0, correct: 0 }
    };

    questions.forEach(question => {
      const type = question.type;
      stats[type].total++;

      const userAnswer = answers[question.id];
      const isCorrect = this.checkAnswer(question, userAnswer);
      if (isCorrect) {
        stats[type].correct++;
      }
    });

    return stats;
  },

  // Check if answer is correct
  checkAnswer(question, userAnswer) {
    if (!userAnswer) return false;

    if (question.type === 'multiple') {
      return this.arraysEqual(userAnswer, question.answer);
    }

    return userAnswer === question.answer;
  },

  // Get answer display text
  getAnswerDisplay(answer, type) {
    if (type === 'multiple' && Array.isArray(answer)) {
      return answer.join('');
    }
    return answer;
  }
};
