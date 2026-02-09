// Exam Mode Logic
class ExamMode {
  constructor() {
    this.allQuestions = [];
    this.examQuestions = [];
    this.currentIndex = 0;
    this.answers = {};
    this.timer = null;
    this.startTime = null;
  }

  async init() {
    await this.loadQuestions();

    // Check for existing exam state
    const savedState = Storage.getExamState();
    if (savedState && this.confirmResume()) {
      this.restoreExamState(savedState);
    } else {
      this.startNewExam();
    }

    this.renderQuestion();
    this.renderPalette();
    this.setupEventListeners();
    this.startTimer();
  }

  async loadQuestions() {
    try {
      // Try to load from QUESTIONS_DATA (embedded data)
      if (typeof QUESTIONS_DATA !== 'undefined') {
        this.allQuestions = QUESTIONS_DATA.questions;
      } else {
        // Fallback to fetch for server environments
        const response = await fetch('js/data/questions.json');
        const data = await response.json();
        this.allQuestions = data.questions;
      }
    } catch (error) {
      console.error('Failed to load questions:', error);
      alert('加载题库失败，请刷新页面重试');
    }
  }

  confirmResume() {
    return confirm('检测到未完成的考试，是否继续？');
  }

  startNewExam() {
    // Random selection: 40 判断题 + 140 单选题 + 10 多选题
    const booleanQuestions = this.allQuestions.filter(q => q.type === 'boolean');
    const singleQuestions = this.allQuestions.filter(q => q.type === 'single');
    const multipleQuestions = this.allQuestions.filter(q => q.type === 'multiple');

    const selectedBoolean = Helpers.randomSelect(booleanQuestions, 40);
    const selectedSingle = Helpers.randomSelect(singleQuestions, 140);
    const selectedMultiple = Helpers.randomSelect(multipleQuestions, 10);

    this.examQuestions = [
      ...selectedBoolean,
      ...selectedSingle,
      ...selectedMultiple
    ];

    this.startTime = Date.now();
    this.answers = {};

    // Save initial state
    this.saveExamState();
  }

  saveExamState() {
    const state = {
      examQuestions: this.examQuestions,
      answers: this.answers,
      currentIndex: this.currentIndex,
      startTime: this.startTime,
      remainingTime: this.timer ? this.timer.getRemaining() : 5400 // 90 minutes in seconds
    };
    Storage.saveExamState(state);
  }

  restoreExamState(state) {
    this.examQuestions = state.examQuestions;
    this.answers = state.answers;
    this.currentIndex = state.currentIndex;
    this.startTime = state.startTime;
  }

  startTimer() {
    const remainingSeconds = this.timer ? this.timer.getRemaining() : 5400;

    this.timer = new Timer(
      Math.ceil(remainingSeconds / 60),
      (timeString) => {
        document.getElementById('timer-value').textContent = timeString;

        // Add warning style when 10 minutes left
        const timerValue = document.getElementById('timer-value');
        if (this.timer.getRemaining() <= 600) {
          timerValue.classList.add('warning');
        }
      },
      () => {
        alert('考试时间到！系统将自动交卷。');
        this.submitExam();
      }
    );

    this.timer.start();
  }

  renderQuestion() {
    if (this.examQuestions.length === 0) {
      document.getElementById('q-content').innerHTML = '<p style="text-align: center; color: #999;">加载题目中...</p>';
      return;
    }

    const question = this.examQuestions[this.currentIndex];

    // Update header
    document.getElementById('q-type').textContent = Helpers.formatQuestionType(question.type);
    document.getElementById('q-number').textContent = `第 ${this.currentIndex + 1} 题 / 共 ${this.examQuestions.length} 题`;
    document.getElementById('q-score').textContent = `${Helpers.getQuestionScore(question.type)}分`;

    // Update question content
    document.getElementById('q-content').textContent = question.question;

    // Render options
    this.renderOptions(question);

    // Restore previous answer if exists
    this.restorePreviousAnswer(question);

    this.updateNavigationButtons();
  }

  renderOptions(question) {
    const optionsContainer = document.getElementById('options');
    optionsContainer.innerHTML = '';

    if (question.type === 'boolean') {
      this.renderBooleanOptions(question, optionsContainer);
    } else if (question.type === 'single') {
      this.renderSingleOptions(question, optionsContainer);
    } else if (question.type === 'multiple') {
      this.renderMultipleOptions(question, optionsContainer);
    }
  }

  renderBooleanOptions(question, container) {
    const options = [
      { key: '√', text: '正确' },
      { key: '×', text: '错误' }
    ];

    options.forEach(option => {
      const label = document.createElement('label');
      label.className = 'exam-option';

      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'answer';
      input.value = option.key;

      const text = document.createElement('span');
      text.className = 'exam-option-text';
      text.textContent = `${option.key} - ${option.text}`;

      label.appendChild(input);
      label.appendChild(text);
      container.appendChild(label);
    });
  }

  renderSingleOptions(question, container) {
    question.options.forEach(option => {
      const label = document.createElement('label');
      label.className = 'exam-option';

      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'answer';
      input.value = option.key;

      const text = document.createElement('span');
      text.className = 'exam-option-text';
      text.textContent = `${option.key}. ${option.text}`;

      label.appendChild(input);
      label.appendChild(text);
      container.appendChild(label);
    });
  }

  renderMultipleOptions(question, container) {
    question.options.forEach(option => {
      const label = document.createElement('label');
      label.className = 'exam-option';

      const input = document.createElement('input');
      input.type = 'checkbox';
      input.name = 'answer';
      input.value = option.key;

      const text = document.createElement('span');
      text.className = 'exam-option-text';
      text.textContent = `${option.key}. ${option.text}`;

      label.appendChild(input);
      label.appendChild(text);
      container.appendChild(label);
    });
  }

  restorePreviousAnswer(question) {
    const answer = this.answers[question.id];
    if (!answer) return;

    if (question.type === 'boolean' || question.type === 'single') {
      const radio = document.querySelector(`input[name="answer"][value="${answer}"]`);
      if (radio) {
        radio.checked = true;
        radio.parentElement.classList.add('selected');
      }
    } else if (question.type === 'multiple' && Array.isArray(answer)) {
      answer.forEach(key => {
        const checkbox = document.querySelector(`input[name="answer"][value="${key}"]`);
        if (checkbox) {
          checkbox.checked = true;
          checkbox.parentElement.classList.add('selected');
        }
      });
    }
  }

  renderPalette() {
    const paletteEl = document.getElementById('palette');
    paletteEl.innerHTML = '';

    this.examQuestions.forEach((q, index) => {
      const dot = document.createElement('div');
      dot.className = 'palette-item';
      dot.textContent = index + 1;

      if (index === this.currentIndex) {
        dot.classList.add('current');
      } else if (this.answers[q.id]) {
        dot.classList.add('answered');
      } else {
        dot.classList.add('unanswered');
      }

      dot.addEventListener('click', () => {
        this.saveCurrentAnswer();
        this.currentIndex = index;
        this.renderQuestion();
        this.renderPalette();
      });

      paletteEl.appendChild(dot);
    });
  }

  getUserAnswer() {
    const question = this.examQuestions[this.currentIndex];

    if (question.type === 'boolean' || question.type === 'single') {
      const selected = document.querySelector('input[name="answer"]:checked');
      return selected ? selected.value : null;
    }

    if (question.type === 'multiple') {
      const selected = document.querySelectorAll('input[name="answer"]:checked');
      return selected.length > 0 ? Array.from(selected).map(el => el.value) : null;
    }
  }

  saveCurrentAnswer() {
    const question = this.examQuestions[this.currentIndex];
    const answer = this.getUserAnswer();

    if (answer !== null) {
      this.answers[question.id] = answer;
      this.saveExamState();
    }
  }

  nextQuestion() {
    if (this.currentIndex < this.examQuestions.length - 1) {
      this.saveCurrentAnswer();
      this.currentIndex++;
      this.renderQuestion();
      this.renderPalette();
    }
  }

  prevQuestion() {
    if (this.currentIndex > 0) {
      this.saveCurrentAnswer();
      this.currentIndex--;
      this.renderQuestion();
      this.renderPalette();
    }
  }

  updateNavigationButtons() {
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');

    prevBtn.disabled = this.currentIndex === 0;
    nextBtn.disabled = this.currentIndex === this.examQuestions.length - 1;
  }

  submitExam() {
    // Save current answer
    this.saveCurrentAnswer();

    // Confirm submission
    const unanswered = this.examQuestions.length - Object.keys(this.answers).length;
    if (unanswered > 0) {
      if (!confirm(`还有 ${unanswered} 题未作答，确定要交卷吗？`)) {
        return;
      }
    }

    // Stop timer
    this.timer.stop();

    // Calculate results
    const results = this.calculateResults();

    // Save to history
    Storage.saveExamResult(results);

    // Clear current exam state
    Storage.clearExamState();

    // Show results
    this.showResults(results);
  }

  calculateResults() {
    let totalScore = 0;
    let correctCount = 0;
    const details = [];
    const stats = {
      boolean: { total: 0, correct: 0 },
      single: { total: 0, correct: 0 },
      multiple: { total: 0, correct: 0 }
    };

    this.examQuestions.forEach(question => {
      const userAnswer = this.answers[question.id];
      const isCorrect = this.checkAnswer(question, userAnswer);
      const questionScore = Helpers.getQuestionScore(question.type);

      // Update stats
      stats[question.type].total++;
      if (isCorrect) {
        stats[question.type].correct++;
      }

      if (isCorrect) {
        totalScore += questionScore;
        correctCount++;
      }

      details.push({
        id: question.id,
        question: question.question,
        type: question.type,
        options: question.options,
        userAnswer: userAnswer,
        correctAnswer: question.answer,
        isCorrect: isCorrect,
        score: isCorrect ? questionScore : 0,
        explanation: question.explanation
      });
    });

    return {
      totalScore: totalScore,
      correctCount: correctCount,
      totalQuestions: this.examQuestions.length,
      passed: totalScore >= 60,
      details: details,
      stats: stats,
      timestamp: Date.now(),
      duration: Date.now() - this.startTime
    };
  }

  checkAnswer(question, userAnswer) {
    if (!userAnswer) return false;

    if (question.type === 'multiple') {
      return Helpers.arraysEqual(userAnswer, question.answer);
    }

    return userAnswer === question.answer;
  }

  showResults(results) {
    // Hide exam content
    document.querySelector('.exam-container').style.display = 'none';

    // Show results modal
    const modal = document.getElementById('results-modal');
    modal.style.display = 'flex';

    // Populate results
    ResultsDisplay.showSummary(results);
  }

  setupEventListeners() {
    document.getElementById('prev-btn').addEventListener('click', () => this.prevQuestion());
    document.getElementById('next-btn').addEventListener('click', () => this.nextQuestion());
    document.getElementById('submit-exam-btn').addEventListener('click', () => this.submitExam());

    // Exit exam confirmation
    document.getElementById('exit-exam').addEventListener('click', (e) => {
      if (!confirm('确定要退出考试吗？未保存的答案将丢失。')) {
        e.preventDefault();
      } else {
        Storage.clearExamState();
      }
    });

    // Option selection visual feedback
    document.addEventListener('change', (e) => {
      if (e.target.name === 'answer') {
        const options = document.querySelectorAll('.exam-option');
        options.forEach(opt => opt.classList.remove('selected'));

        if (e.target.type === 'radio') {
          e.target.parentElement.classList.add('selected');
        } else if (e.target.type === 'checkbox') {
          if (e.target.checked) {
            e.target.parentElement.classList.add('selected');
          } else {
            e.target.parentElement.classList.remove('selected');
          }
        }
      }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        this.prevQuestion();
      } else if (e.key === 'ArrowRight') {
        this.nextQuestion();
      }
    });
  }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
  const exam = new ExamMode();
  exam.init();
});
