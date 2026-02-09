// Results Display Logic
const ResultsDisplay = {
  showSummary(results) {
    const summaryEl = document.getElementById('results-summary');
    const passStatus = results.passed ? 'passed' : 'failed';
    const passText = results.passed ? '✓ 及格' : '✗ 不及格';

    const statsHtml = this.generateStatsHtml(results.stats);

    summaryEl.innerHTML = `
      <div class="score-display">
        <div class="score-number">${Helpers.formatScore(results.totalScore)}</div>
        <div class="score-label">总分 / 100分</div>
        <div class="pass-status ${passStatus}">${passText}</div>
      </div>

      <div class="stats-breakdown">
        <div class="stat-card boolean">
          <div class="stat-card-title">判断题</div>
          <div class="stat-card-value">${results.stats.boolean.correct}/${results.stats.boolean.total}</div>
          <div class="stat-card-title">${Helpers.calculatePercentage(results.stats.boolean.correct, results.stats.boolean.total)}%</div>
        </div>
        <div class="stat-card single">
          <div class="stat-card-title">单选题</div>
          <div class="stat-card-value">${results.stats.single.correct}/${results.stats.single.total}</div>
          <div class="stat-card-title">${Helpers.calculatePercentage(results.stats.single.correct, results.stats.single.total)}%</div>
        </div>
        <div class="stat-card multiple">
          <div class="stat-card-title">多选题</div>
          <div class="stat-card-value">${results.stats.multiple.correct}/${results.stats.multiple.total}</div>
          <div class="stat-card-title">${Helpers.calculatePercentage(results.stats.multiple.correct, results.stats.multiple.total)}%</div>
        </div>
      </div>

      <div style="margin-top: var(--spacing-lg); padding-top: var(--spacing-lg); border-top: 1px solid var(--border-color); text-align: center; color: var(--text-secondary);">
        <p>正确率: ${Helpers.calculatePercentage(results.correctCount, results.totalQuestions)}% (${results.correctCount}/${results.totalQuestions})</p>
        <p>用时: ${Helpers.formatDuration(results.duration)}</p>
      </div>
    `;
  },

  generateStatsHtml(stats) {
    const booleanPercent = Helpers.calculatePercentage(stats.boolean.correct, stats.boolean.total);
    const singlePercent = Helpers.calculatePercentage(stats.single.correct, stats.single.total);
    const multiplePercent = Helpers.calculatePercentage(stats.multiple.correct, stats.multiple.total);

    return `
      <div class="stat-item">
        <strong>判断题:</strong> ${stats.boolean.correct}/${stats.boolean.total} (${booleanPercent}%)
      </div>
      <div class="stat-item">
        <strong>单选题:</strong> ${stats.single.correct}/${stats.single.total} (${singlePercent}%)
      </div>
      <div class="stat-item">
        <strong>多选题:</strong> ${stats.multiple.correct}/${stats.multiple.total} (${multiplePercent}%)
      </div>
    `;
  },

  showDetails(results) {
    const detailsEl = document.getElementById('results-details');
    let detailsHtml = '<h3>详细回顾</h3>';

    results.details.forEach((detail, index) => {
      const resultClass = detail.isCorrect ? 'correct' : 'incorrect';
      const resultText = detail.isCorrect ? '✓ 正确' : '✗ 错误';
      const userAnswerDisplay = this.formatAnswer(detail.userAnswer, detail.type);
      const correctAnswerDisplay = this.formatAnswer(detail.correctAnswer, detail.type);

      detailsHtml += `
        <div class="result-item ${resultClass}">
          <div class="result-question">
            第 ${index + 1} 题 (${Helpers.formatQuestionType(detail.type)}) - ${resultText}
          </div>
          <div style="margin: var(--spacing-md) 0;">
            <strong>题目:</strong> ${detail.question}
          </div>
          <div class="result-answer">
            <span class="result-answer-label">你的答案:</span>
            <span>${userAnswerDisplay || '未作答'}</span>
          </div>
          <div class="result-answer">
            <span class="result-answer-label">正确答案:</span>
            <span>${correctAnswerDisplay}</span>
          </div>
          <div class="result-explanation">
            <strong>解释:</strong> ${detail.explanation}
          </div>
        </div>
      `;
    });

    detailsEl.innerHTML = detailsHtml;
  },

  formatAnswer(answer, type) {
    if (!answer) return '';

    if (type === 'multiple' && Array.isArray(answer)) {
      return answer.join('');
    }

    return answer;
  },

  toggleDetails() {
    const detailsEl = document.getElementById('results-details');
    const reviewBtn = document.getElementById('review-btn');

    if (detailsEl.style.display === 'none') {
      detailsEl.style.display = 'block';
      reviewBtn.textContent = '隐藏详情';
    } else {
      detailsEl.style.display = 'none';
      reviewBtn.textContent = '查看详情';
    }
  },

  retakeExam() {
    Storage.clearExamState();
    location.href = 'exam.html';
  },

  goHome() {
    Storage.clearExamState();
    location.href = 'index.html';
  }
};

// Setup results modal event listeners
document.addEventListener('DOMContentLoaded', () => {
  const reviewBtn = document.getElementById('review-btn');
  const retakeBtn = document.getElementById('retake-btn');
  const homeBtn = document.getElementById('home-btn');

  if (reviewBtn) {
    reviewBtn.addEventListener('click', () => {
      ResultsDisplay.toggleDetails();
    });
  }

  if (retakeBtn) {
    retakeBtn.addEventListener('click', () => {
      ResultsDisplay.retakeExam();
    });
  }

  if (homeBtn) {
    homeBtn.addEventListener('click', () => {
      ResultsDisplay.goHome();
    });
  }
});

// Override the showResults method to include details
const originalShowResults = window.ExamMode ? ExamMode.prototype.showResults : null;
if (originalShowResults) {
  ExamMode.prototype.showResults = function(results) {
    // Hide exam content
    document.querySelector('.exam-container').style.display = 'none';

    // Show results modal
    const modal = document.getElementById('results-modal');
    modal.style.display = 'flex';

    // Populate results
    ResultsDisplay.showSummary(results);
    ResultsDisplay.showDetails(results);
  };
}
