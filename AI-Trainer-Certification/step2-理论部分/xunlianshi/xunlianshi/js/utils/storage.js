// Storage utility for managing localStorage
const Storage = {
  // Training mode progress
  saveTrainingProgress(questionId, answer, isCorrect) {
    const key = 'training_progress';
    const progress = this.getTrainingProgress();
    progress[questionId] = {
      answer: answer,
      isCorrect: isCorrect,
      timestamp: Date.now()
    };
    localStorage.setItem(key, JSON.stringify(progress));
  },

  getTrainingProgress() {
    const data = localStorage.getItem('training_progress');
    return data ? JSON.parse(data) : {};
  },

  resetTrainingProgress() {
    localStorage.removeItem('training_progress');
  },

  // Exam mode state
  saveExamState(examData) {
    localStorage.setItem('current_exam', JSON.stringify(examData));
  },

  getExamState() {
    const data = localStorage.getItem('current_exam');
    return data ? JSON.parse(data) : null;
  },

  clearExamState() {
    localStorage.removeItem('current_exam');
  },

  // Exam history
  saveExamResult(result) {
    const history = this.getExamHistory();
    history.push(result);
    localStorage.setItem('exam_history', JSON.stringify(history));
  },

  getExamHistory() {
    const data = localStorage.getItem('exam_history');
    return data ? JSON.parse(data) : [];
  },

  clearExamHistory() {
    localStorage.removeItem('exam_history');
  }
};
