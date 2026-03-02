const fs = require('fs');
const path = require('path');

// Read the tiku.txt file
const tikuPath = path.join(__dirname, 'tiku.txt');
const content = fs.readFileSync(tikuPath, 'utf-8');
const lines = content.split('\n');

// Helper function to extract options from question text
function extractOptions(questionText) {
  const optionPattern = /\(([A-E])\)([^(]*?)(?=\([A-E]\)|$)/g;
  const options = [];
  let match;

  while ((match = optionPattern.exec(questionText)) !== null) {
    options.push({
      key: match[1],
      text: match[2].trim()
    });
  }

  return options.length > 0 ? options : null;
}

// Helper function to remove options from question text
function removeOptionsFromQuestion(questionText) {
  return questionText.replace(/\s*\([A-E]\)[^(]*?(?=\([A-E]\)|$)/g, '').trim();
}

// Parse the file
const questions = [];
let currentQuestion = null;
let currentType = null;
let questionId = 1;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i].trim();

  // Skip empty lines
  if (!line) continue;

  // Detect section headers
  if (line.includes('判断题')) {
    currentType = 'boolean';
    continue;
  }
  if (line.includes('单选题')) {
    currentType = 'single';
    continue;
  }
  if (line.includes('多选题')) {
    currentType = 'multiple';
    continue;
  }

  // Detect question start (number followed by period and space)
  const questionMatch = line.match(/^(\d+)\.\s+(.+)$/);
  if (questionMatch) {
    // Save previous question if exists
    if (currentQuestion) {
      questions.push(currentQuestion);
    }

    const questionNumber = parseInt(questionMatch[1]);
    const questionText = questionMatch[2];

    // Extract options if present
    const options = extractOptions(questionText);
    const cleanQuestion = removeOptionsFromQuestion(questionText);

    currentQuestion = {
      id: questionId++,
      type: currentType,
      category: currentType === 'boolean' ? '判断题' : (currentType === 'single' ? '单选题' : '多选题'),
      question: cleanQuestion,
      options: options,
      answer: null,
      explanation: null
    };
  }
  // Detect answer line
  else if (line.startsWith('答案：')) {
    if (currentQuestion) {
      let answer = line.substring(3).trim();

      // Fix the ABCED typo at line 3256
      if (answer === 'ABCED') {
        answer = 'ABCDE';
        console.log(`Fixed typo at question ${currentQuestion.id}: ABCED → ABCDE`);
      }

      // For multiple choice, convert string to array
      if (currentQuestion.type === 'multiple') {
        currentQuestion.answer = answer.split('');
      } else {
        currentQuestion.answer = answer;
      }
    }
  }
  // Detect explanation line
  else if (line.startsWith('解释：')) {
    if (currentQuestion) {
      currentQuestion.explanation = line.substring(3).trim();
    }
  }
}

// Don't forget the last question
if (currentQuestion) {
  questions.push(currentQuestion);
}

// Create the final JSON structure
const output = {
  version: '1.0',
  lastUpdated: new Date().toISOString().split('T')[0],
  totalQuestions: questions.length,
  questions: questions
};

// Create js/data directory if it doesn't exist
const dataDir = path.join(__dirname, 'js', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Write to questions.json
const outputPath = path.join(dataDir, 'questions.json');
fs.writeFileSync(outputPath, JSON.stringify(output, null, 2), 'utf-8');

console.log(`✓ Conversion complete!`);
console.log(`✓ Total questions: ${questions.length}`);
console.log(`✓ Output file: ${outputPath}`);

// Verify the data
const booleanCount = questions.filter(q => q.type === 'boolean').length;
const singleCount = questions.filter(q => q.type === 'single').length;
const multipleCount = questions.filter(q => q.type === 'multiple').length;

console.log(`\nQuestion breakdown:`);
console.log(`  - 判断题: ${booleanCount}`);
console.log(`  - 单选题: ${singleCount}`);
console.log(`  - 多选题: ${multipleCount}`);

// Sample verification
console.log(`\nSample questions:`);
console.log(`  Q1 (判断题): ${questions[0].question}`);
console.log(`    Answer: ${questions[0].answer}`);
console.log(`  Q301 (单选题): ${questions[300].question}`);
console.log(`    Options: ${questions[300].options.map(o => o.key).join(', ')}`);
console.log(`    Answer: ${questions[300].answer}`);
console.log(`  Q601 (多选题): ${questions[600].question}`);
console.log(`    Options: ${questions[600].options.map(o => o.key).join(', ')}`);
console.log(`    Answer: ${questions[600].answer.join('')}`);
