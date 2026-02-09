// Training Mode Logic
class TrainingMode {
  constructor() {
    this.allQuestions = [];
    this.filteredQuestions = [];
    this.currentIndex = 0;
    this.progress = Storage.getTrainingProgress();
  }

  async init() {
    await this.loadQuestions();
    this.applyFilters();
    this.renderQuestion();
    this.setupEventListeners();
    this.updateProgress();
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

  applyFilters() {
    const typeFilters = this.getSelectedTypes();
    const statusFilter = this.getSelectedStatus();

    this.filteredQuestions = this.allQuestions.filter(q => {
      const typeMatch = typeFilters.includes(q.type);
      const statusMatch = this.matchesStatus(q, statusFilter);
      return typeMatch && statusMatch;
    });

    this.currentIndex = 0;
  }

  getSelectedTypes() {
    const checkboxes = document.querySelectorAll('.type-filter:checked');
    return Array.from(checkboxes).map(cb => cb.value);
  }

  getSelectedStatus() {
    const radio = document.querySelector('input[name="status"]:checked');
    return radio ? radio.value : 'all';
  }

  matchesStatus(question, status) {
    const progress = this.progress[question.id];

    if (status === 'all') return true;
    if (status === 'unanswered') return !progress;
    if (status === 'correct') return progress && progress.isCorrect;
    if (status === 'incorrect') return progress && !progress.isCorrect;

    return true;
  }

  renderQuestion() {
    if (this.filteredQuestions.length === 0) {
      document.getElementById('q-content').innerHTML = '<p style="text-align: center; color: #999;">没有符合条件的题目</p>';
      document.getElementById('options').innerHTML = '';
      document.getElementById('feedback').style.display = 'none';
      document.getElementById('explanation').style.display = 'none';
      this.updateNavigationButtons();
      return;
    }

    const question = this.filteredQuestions[this.currentIndex];

    // Update header
    document.getElementById('q-type').textContent = Helpers.formatQuestionType(question.type);
    document.getElementById('q-number').textContent = `第 ${this.currentIndex + 1} 题`;

    // Update question content
    document.getElementById('q-content').textContent = question.question;

    // Render options
    this.renderOptions(question);

    // Clear feedback and explanation
    document.getElementById('feedback').style.display = 'none';
    document.getElementById('explanation').style.display = 'none';

    // Restore previous answer if exists
    this.restorePreviousAnswer(question);

    this.updateNavigationButtons();
    this.updateProgress();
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
      label.className = 'option';

      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'answer';
      input.value = option.key;

      const text = document.createElement('span');
      text.className = 'option-text';
      text.textContent = `${option.key} - ${option.text}`;

      label.appendChild(input);
      label.appendChild(text);
      container.appendChild(label);
    });
  }

  renderSingleOptions(question, container) {
    question.options.forEach(option => {
      const label = document.createElement('label');
      label.className = 'option';

      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'answer';
      input.value = option.key;

      const text = document.createElement('span');
      text.className = 'option-text';
      text.textContent = `${option.key}. ${option.text}`;

      label.appendChild(input);
      label.appendChild(text);
      container.appendChild(label);
    });
  }

  renderMultipleOptions(question, container) {
    question.options.forEach(option => {
      const label = document.createElement('label');
      label.className = 'option';

      const input = document.createElement('input');
      input.type = 'checkbox';
      input.name = 'answer';
      input.value = option.key;

      const text = document.createElement('span');
      text.className = 'option-text';
      text.textContent = `${option.key}. ${option.text}`;

      label.appendChild(input);
      label.appendChild(text);
      container.appendChild(label);
    });
  }

  restorePreviousAnswer(question) {
    const progress = this.progress[question.id];
    if (!progress) return;

    const answer = progress.answer;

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

  getUserAnswer() {
    const question = this.filteredQuestions[this.currentIndex];

    if (question.type === 'boolean' || question.type === 'single') {
      const selected = document.querySelector('input[name="answer"]:checked');
      return selected ? selected.value : null;
    }

    if (question.type === 'multiple') {
      const selected = document.querySelectorAll('input[name="answer"]:checked');
      return selected.length > 0 ? Array.from(selected).map(el => el.value) : null;
    }
  }

  checkAnswer(question, userAnswer) {
    if (!userAnswer) return false;

    if (question.type === 'multiple') {
      return Helpers.arraysEqual(userAnswer, question.answer);
    }

    return userAnswer === question.answer;
  }

  submitAnswer() {
    const question = this.filteredQuestions[this.currentIndex];
    const userAnswer = this.getUserAnswer();

    if (userAnswer === null) {
      alert('请先选择答案');
      return;
    }

    const isCorrect = this.checkAnswer(question, userAnswer);

    // Save progress
    Storage.saveTrainingProgress(question.id, userAnswer, isCorrect);
    this.progress = Storage.getTrainingProgress();

    // Show feedback
    this.showFeedback(isCorrect);

    // Show explanation if wrong
    if (!isCorrect) {
      this.showExplanation(question.explanation);
    }

    // Disable submit button
    document.getElementById('submit-answer-btn').disabled = true;
  }

  showFeedback(isCorrect) {
    const feedbackEl = document.getElementById('feedback');
    feedbackEl.style.display = 'block';
    feedbackEl.className = isCorrect ? 'feedback correct' : 'feedback incorrect';
    feedbackEl.textContent = isCorrect ? '✓ 正确' : '✗ 错误';
  }

  showExplanation(explanation) {
    const explanationEl = document.getElementById('explanation');
    explanationEl.style.display = 'block';
    explanationEl.innerHTML = `<strong>解释：</strong>${explanation}`;
  }

  nextQuestion() {
    if (this.currentIndex < this.filteredQuestions.length - 1) {
      this.currentIndex++;
      this.renderQuestion();
    }
  }

  prevQuestion() {
    if (this.currentIndex > 0) {
      this.currentIndex--;
      this.renderQuestion();
    }
  }

  updateNavigationButtons() {
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    const submitBtn = document.getElementById('submit-answer-btn');

    prevBtn.disabled = this.currentIndex === 0;
    nextBtn.disabled = this.currentIndex === this.filteredQuestions.length - 1;

    // Check if current question is already answered
    if (this.filteredQuestions.length > 0) {
      const question = this.filteredQuestions[this.currentIndex];
      const isAnswered = this.progress[question.id];
      submitBtn.disabled = !!isAnswered;
    }
  }

  updateProgress() {
    const totalFiltered = this.filteredQuestions.length;
    const currentNum = totalFiltered > 0 ? this.currentIndex + 1 : 0;
    document.getElementById('current-progress').textContent = `${currentNum}/${totalFiltered}`;
  }

  resetProgress() {
    if (confirm('确定要重置所有进度吗？此操作不可撤销。')) {
      Storage.resetTrainingProgress();
      this.progress = {};
      this.applyFilters();
      this.renderQuestion();
    }
  }

  setupEventListeners() {
    // Navigation buttons
    document.getElementById('prev-btn').addEventListener('click', () => this.prevQuestion());
    document.getElementById('next-btn').addEventListener('click', () => this.nextQuestion());
    document.getElementById('submit-answer-btn').addEventListener('click', () => this.submitAnswer());

    // Reset button
    document.getElementById('reset-btn').addEventListener('click', () => this.resetProgress());

    // Filter changes
    document.querySelectorAll('.type-filter').forEach(checkbox => {
      checkbox.addEventListener('change', () => {
        this.applyFilters();
        this.renderQuestion();
      });
    });

    document.querySelectorAll('input[name="status"]').forEach(radio => {
      radio.addEventListener('change', () => {
        this.applyFilters();
        this.renderQuestion();
      });
    });

    // Option selection visual feedback
    document.addEventListener('change', (e) => {
      if (e.target.name === 'answer') {
        const options = document.querySelectorAll('.option');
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
      } else if (e.key === 'Enter') {
        const submitBtn = document.getElementById('submit-answer-btn');
        if (!submitBtn.disabled) {
          this.submitAnswer();
        }
      }
    });
  }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
  const training = new TrainingMode();
  training.init();
});
