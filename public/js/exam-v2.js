// ===================================
// Exam JavaScript
// ===================================

let examData = {
  examType: "",
  subject: "",
  questions: [],
  currentQuestion: 0,
  answers: {},
  flags: {}, // Track flagged questions
  timeRemaining: 0,
  timerInterval: null,
  duration: 0,
};

// ===================================
// Initializers
// ===================================

// Initialize exam from localStorage or URL params
function initExam() {
  const urlParams = new URLSearchParams(window.location.search);
  examData.examType = urlParams.get("type") || localStorage.getItem("examType");
  examData.subject =
    urlParams.get("subject") || localStorage.getItem("examSubject");

  if (!examData.examType) {
    window.location.href = "/views/student/dashboard.html";
    return;
  }

  // Load exam configuration
  loadExamConfig();
}

// Load exam configuration (Stub - replace with actual API call)
async function loadExamConfig() {
  try {
    // Faking a response for demonstration purposes
    const mockConfig = {
      name: "CBT English Language",
      duration: 30, // 30 minutes
      questionCount: 20,
      questions: Array(20)
        .fill(null)
        .map((_, i) => ({
          id: `q${i + 1}`,
          text: `This is a sample question text for the exam. Select the correct option related to the subject matter.`,
          options: [
            "Option A: This is the first choice.",
            "Option B: This is the correct choice.",
            "Option C: This is an incorrect choice.",
            "Option D: Another incorrect choice.",
          ],
        })),
    };

    const config = mockConfig;

    examData.duration = config.duration * 60; // Convert to seconds
    examData.timeRemaining = examData.duration;
    examData.questions = config.questions;

    // Check for existing session
    const session = JSON.parse(localStorage.getItem("examSession"));
    if (session) {
      // Only merge the state data, not the config data
      examData.currentQuestion = session.currentQuestion || 0;
      examData.answers = session.answers || {};
      examData.flags = session.flags || {};
      examData.timeRemaining = session.timeRemaining || examData.duration;
    }

    // Update UI if on instructions page
    if (document.getElementById("examType")) {
      updateInstructionsUI(config);
    }
  } catch (error) {
    console.error("Error loading exam config:", error);
  }
}

// Update instructions page UI
function updateInstructionsUI(config) {
  document.getElementById("examType").textContent = config.name;
  document.getElementById("questionCount").textContent = config.questionCount;
  document.getElementById("duration").textContent = config.duration;
}

// ===================================
// Exam Flow Functions
// ===================================

// Start the exam (called from instructions page)
function startExam() {
  if (examData.questions.length === 0) {
    // Replace alert with custom modal in production
    console.error("Exam questions not loaded. Cannot start.");
    return;
  }

  // Save initial session data
  saveExamSession();

  // Redirect to exam page
  window.location.href = "/views/student/exam-page.html";
}

// Load and display the current question
function loadQuestion(index) {
  if (index < 0 || index >= examData.questions.length) return;

  examData.currentQuestion = index;
  saveExamSession();
  updateQuestionUI();
}

// Go to the previous question
function prevQuestion() {
  loadQuestion(examData.currentQuestion - 1);
}

// Go to the next question
function nextQuestion() {
  loadQuestion(examData.currentQuestion + 1);
}

// Toggle flag status for current question
function toggleFlag() {
  const q = examData.questions[examData.currentQuestion];
  const qId = q.id;
  examData.flags[qId] = !examData.flags[qId];
  saveExamSession();

  // Update button text and icon
  const flagIcon = document.getElementById("flagIcon");
  const flagText = document.getElementById("flagText");
  const isFlagged = examData.flags[qId];

  if (isFlagged) {
    flagIcon.textContent = "flag";
    flagText.textContent = "Unflag for Review";
  } else {
    flagIcon.textContent = "flag";
    flagText.textContent = "Flag for Review";
  }

  // Also update the question grid button
  updateQuestionGrid();
}

// ===================================
// UI Update Functions
// ===================================

// Update the main question area
function updateQuestionUI() {
  const q = examData.questions[examData.currentQuestion];
  const qIndex = examData.currentQuestion;
  const totalQuestions = examData.questions.length;

  // 1. Update Header
  document.getElementById("subjectTitle").textContent = examData.subject;
  document.getElementById("questionCounter").textContent = `Question ${
    qIndex + 1
  } of ${totalQuestions}`;

  // 1b. Update Progress Bar
  const progressBarFill = document.getElementById("progressBarFill");
  if (progressBarFill) {
    // Calculate percentage based on current question index (1/20 = 5%, 20/20 = 100%)
    const progressPercentage = ((qIndex + 1) / totalQuestions) * 100;
    progressBarFill.style.width = `${progressPercentage}%`;
  }

  // 2. Update Question Block
  const questionBlock = document.querySelector(".question-block");

  // Update Question Text
  questionBlock.querySelector(".question-text").innerHTML = `Question ${
    qIndex + 1
  }. ${q.text}`;

  // Update Options
  const optionsList = questionBlock.querySelector(".options-list");
  optionsList.innerHTML = ""; // Clear existing options

  q.options.forEach((optionText, index) => {
    const optionChar = String.fromCharCode(65 + index); // A, B, C, D
    const optionId = `${q.id}-${optionChar}`;

    const label = document.createElement("label");
    label.className = "option-item";
    label.innerHTML = `
      <input class="option-input" type="radio" name="answer_${q.id}" value="${optionChar}" id="${optionId}">
      <span class="option-label" data-option="${optionChar}">${optionText}</span>
    `;

    // Set change listener
    label.querySelector(".option-input").addEventListener("change", (e) => {
      saveAnswer(q.id, e.target.value);
    });

    optionsList.appendChild(label);
  });

  // Load saved answer
  if (examData.answers[q.id]) {
    const selectedInput = document.getElementById(
      `${q.id}-${examData.answers[q.id]}`
    );
    if (selectedInput) selectedInput.checked = true;
  }

  // 3. Update Flag Button
  const flagIcon = document.getElementById("flagIcon");
  const flagText = document.getElementById("flagText");
  const isFlagged = examData.flags[q.id];

  if (isFlagged) {
    flagIcon.textContent = "flag";
    flagText.textContent = "Unflag for Review";
  } else {
    flagIcon.textContent = "flag";
    flagText.textContent = "Flag for Review";
  }

  // 4. Update Navigation Buttons
  document.getElementById("btnPrev").disabled = qIndex === 0;
  document.getElementById("btnNext").disabled = qIndex === totalQuestions - 1;

  // 5. Update Question Grid
  updateQuestionGrid();
}

// Dynamically generate and update the question number grid
function updateQuestionGrid() {
  const grid = document.getElementById("questionGrid");
  if (!grid) return;

  // Clear static content from HTML
  grid.innerHTML = "";

  examData.questions.forEach((q, index) => {
    const btn = document.createElement("button");
    btn.className = "question-number-btn";
    btn.textContent = index + 1;
    btn.setAttribute("data-question-id", q.id);
    btn.onclick = () => loadQuestion(index);

    // Apply CSS classes based on state
    if (index === examData.currentQuestion) {
      btn.classList.add("current");
    } else if (examData.answers[q.id]) {
      btn.classList.add("answered");
    }

    if (examData.flags[q.id]) {
      btn.classList.add("flagged");
    }

    grid.appendChild(btn);
  });
}

// Update the timer display every second
function updateTimerDisplay() {
  const minutes = Math.floor(examData.timeRemaining / 60);
  const seconds = examData.timeRemaining % 60;

  const timerText = document.getElementById("timerText");
  if (timerText) {
    timerText.textContent = `${String(minutes).padStart(2, "0")}:${String(
      seconds
    ).padStart(2, "0")}`;
  }

  if (examData.timeRemaining <= 0) {
    clearInterval(examData.timerInterval);
    submitExam(true); // Auto-submit
  } else {
    examData.timeRemaining--;
    saveExamSession();
  }
}

// Start the timer
function startTimer() {
  if (examData.timerInterval) clearInterval(examData.timerInterval);
  examData.timerInterval = setInterval(updateTimerDisplay, 1000);
}

// ===================================
// Data Management
// ===================================

// Save answer to the data structure
function saveAnswer(questionId, answer) {
  examData.answers[questionId] = answer;
  saveExamSession();
  updateQuestionGrid();
}

// Save exam session to localStorage
function saveExamSession() {
  localStorage.setItem(
    "examSession",
    JSON.stringify({
      currentQuestion: examData.currentQuestion,
      answers: examData.answers,
      flags: examData.flags,
      timeRemaining: examData.timeRemaining,
    })
  );
}

// ===================================
// Submission and Exit
// ===================================

// Confirm submission
function confirmSubmit() {
  const answeredCount = Object.keys(examData.answers).length;
  const totalCount = examData.questions.length;

  document.getElementById("answeredCount").textContent = answeredCount;
  document.getElementById("totalCount").textContent = totalCount;

  // Use custom modal display logic
  const submitModal = document.getElementById("submitModal");
  if (submitModal) submitModal.classList.add("active");
}

// Handle exam submission
async function submitExam(isAutoSubmit = false) {
  closeModal("submitModal");

  if (examData.timerInterval) clearInterval(examData.timerInterval);

  try {
    // This is a stub for demonstration. In a real app, you would make an API call.
    console.log("Submitting exam data:", examData.answers);

    // Faking a successful submission flow (replace alert with custom modal/toast)
    localStorage.removeItem("examSession");
    localStorage.setItem(
      "examResult",
      JSON.stringify({
        score: 15,
        total: 20,
        timeTaken: examData.duration - examData.timeRemaining,
      })
    );

    // In a production app, replace 'alert'
    console.log(
      isAutoSubmit
        ? "Time's up! Exam submitted automatically."
        : "Exam submitted successfully."
    );

    // Redirect after a short delay for visibility
    setTimeout(() => {
      window.location.href = "/views/student/results.html";
    }, 500);
  } catch (error) {
    console.error("Error submitting exam:", error);
    // In a production app, replace 'alert'
    console.log("Failed to submit exam. Please try again.");
  }
}

// Confirm exit
function confirmExit() {
  // Use custom modal display logic
  const exitModal = document.getElementById("exitModal");
  if (exitModal) exitModal.classList.add("active");
}

function exitExam() {
  clearInterval(examData.timerInterval);
  localStorage.removeItem("examSession");
  window.location.href = "/views/student/dashboard.html";
}

// Modal controls
function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.remove("active");
}

// Go back
function goBack() {
  window.history.back();
}

// ===================================
// Initialization Logic
// ===================================

document.addEventListener("DOMContentLoaded", () => {
  // Simple check based on URL structure
  if (window.location.pathname.includes("exam-instructions")) {
    initExam();
    // Attach start button event listener
    const startButton = document.getElementById("btnStartExam");
    if (startButton) {
      startButton.addEventListener("click", startExam);
    }
  } else if (window.location.pathname.includes("exam-page")) {
    // Load data and start the exam view
    loadExamConfig().then(() => {
      if (examData.questions.length > 0) {
        loadQuestion(examData.currentQuestion);
        startTimer();
      } else {
        console.error("No questions loaded. Redirecting.");
        // Redirect happens after config load failure
      }
    });
  }
});
