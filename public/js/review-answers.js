// ===================================
// Review Answers JavaScript (FIXED)
// ===================================

let reviewData = {
  questions: [],
  examType: "",
  subject: "",
  subjects: [],
  totalQuestions: 0,
  correctAnswers: 0,
  wrongAnswers: 0,
  unanswered: 0,
  currentQuestion: 0,
};

document.addEventListener("DOMContentLoaded", () => {
  // Check authentication
  if (!AuthUtils.requireAuth("student")) return;

  loadReviewData();
});

// Load review data from localStorage
function loadReviewData() {
  const storedData = localStorage.getItem("reviewData");

  if (!storedData) {
    console.error("No review data found");
    UIUtils.showToast("error", "No Data Found", "Review data not available");
    setTimeout(() => {
      window.location.href = "/student/student-dashboard.html";
    }, 2000);
    return;
  }

  try {
    reviewData = JSON.parse(storedData);
    console.log("Loaded review data:", reviewData);

    // Validate data
    if (!reviewData.questions || reviewData.questions.length === 0) {
      throw new Error("No questions found in review data");
    }

    // Update score badge
    updateScoreBadge();

    // Display first question
    displayQuestion();
  } catch (error) {
    console.error("Error loading review data:", error);
    UIUtils.showToast("error", "Invalid Data", "Could not load review data");
    setTimeout(() => {
      window.location.href = "/student/student-dashboard.html";
    }, 2000);
  }
}

// Update score badge
function updateScoreBadge() {
  const percentage = Math.round(
    (reviewData.correctAnswers / reviewData.totalQuestions) * 100
  );
  document.getElementById("scoreText").textContent = `${percentage}%`;

  const scoreBadge = document.getElementById("scoreBadge");
  if (percentage >= 70) {
    scoreBadge.style.backgroundColor = "#10b981";
  } else if (percentage >= 50) {
    scoreBadge.style.backgroundColor = "#f59e0b";
  } else {
    scoreBadge.style.backgroundColor = "#ef4444";
  }
}

// Display current question
function displayQuestion() {
  const question = reviewData.questions[reviewData.currentQuestion];

  if (!question) {
    console.error("Question not found at index:", reviewData.currentQuestion);
    return;
  }

  console.log("Displaying question:", question);

  // Update exam title based on exam type
  let examTitle = "Review Answers";
  if (reviewData.examType === "waec") {
    examTitle = `WAEC ${reviewData.subject} - Review`;
  } else if (reviewData.examType === "jamb") {
    // Determine which subject this question belongs to
    const questionIndex = reviewData.currentQuestion;
    const subjectIndex = Math.floor(questionIndex / 40);
    const currentSubject = reviewData.subjects?.[subjectIndex] || "JAMB";
    examTitle = `JAMB ${currentSubject} - Review`;
  }
  document.getElementById("examTitle").textContent = examTitle;

  // Update counter
  document.getElementById("questionCounter").textContent = `Question ${
    reviewData.currentQuestion + 1
  } of ${reviewData.questions.length}`;

  // Update progress
  const progress =
    ((reviewData.currentQuestion + 1) / reviewData.questions.length) * 100;
  document.getElementById("progressFill").style.width = `${progress}%`;

  // Display question text
  const questionText =
    question.question || question.text || "Question text not available";
  document.getElementById("questionText").textContent = questionText;

  // Get user's answer and correct answer
  const userAnswer = question.userAnswer;
  const correctAnswer = question.correctAnswer;
  const isCorrect = question.isCorrect;

  // Update question status
  updateQuestionStatus(isCorrect, userAnswer);

  // Display options
  displayOptions(question, userAnswer, correctAnswer);

  // Show explanation if available
  displayExplanation(question.explanation);

  // Update navigation buttons
  updateNavigationButtons();
}

// Update question status badge
function updateQuestionStatus(isCorrect, userAnswer) {
  const statusDiv = document.getElementById("questionStatus");
  const statusIcon = document.getElementById("statusIcon");
  const statusText = document.getElementById("statusText");

  if (userAnswer === null || userAnswer === undefined) {
    // Unanswered
    statusDiv.className = "question-status status-unanswered";
    statusIcon.textContent = "remove_circle";
    statusText.textContent = "Not Answered";
  } else if (isCorrect) {
    // Correct
    statusDiv.className = "question-status status-correct";
    statusIcon.textContent = "check_circle";
    statusText.textContent = "Correct Answer";
  } else {
    // Wrong
    statusDiv.className = "question-status status-wrong";
    statusIcon.textContent = "cancel";
    statusText.textContent = "Wrong Answer";
  }
}

// Display options with correct/incorrect indicators
function displayOptions(question, userAnswer, correctAnswer) {
  const container = document.getElementById("optionsContainer");
  container.innerHTML = "";

  const options = question.options || [];

  options.forEach((option, index) => {
    const optionDiv = document.createElement("div");
    optionDiv.className = "option-item review-option";

    // Convert answers to comparable format (handle both letter and index)
    const indexLetter = String.fromCharCode(97 + index); // 0->a, 1->b, etc.
    const correctAnswerLetter = correctAnswer?.toLowerCase();
    const userAnswerLetter =
      typeof userAnswer === "number"
        ? String.fromCharCode(97 + userAnswer)
        : userAnswer?.toLowerCase();

    const isCorrectOption = indexLetter === correctAnswerLetter;
    const isUserAnswer =
      indexLetter === userAnswerLetter || index === userAnswer;

    // Add appropriate classes
    if (isCorrectOption) {
      optionDiv.classList.add("correct-answer");
    }

    if (isUserAnswer && !isCorrectOption) {
      optionDiv.classList.add("wrong-answer");
    }

    if (isUserAnswer) {
      optionDiv.classList.add("selected");
    }

    // Create option content
    let iconHTML = "";
    if (isCorrectOption) {
      iconHTML =
        '<span class="material-symbols-outlined option-icon correct-icon">check_circle</span>';
    } else if (isUserAnswer && !isCorrectOption) {
      iconHTML =
        '<span class="material-symbols-outlined option-icon wrong-icon">cancel</span>';
    }

    optionDiv.innerHTML = `
      <div class="option-radio">
        ${iconHTML}
      </div>
      <span class="option-text">${option}</span>
    `;

    container.appendChild(optionDiv);
  });
}

// Display explanation if available
function displayExplanation(explanation) {
  const explanationDiv = document.getElementById("answerExplanation");
  const explanationText = document.getElementById("explanationText");

  if (explanation && explanation.trim() !== "") {
    explanationText.textContent = explanation;
    explanationDiv.style.display = "block";
  } else {
    explanationDiv.style.display = "none";
  }
}

// Update navigation buttons
function updateNavigationButtons() {
  const btnPrevious = document.getElementById("btnPrevious");
  const btnNext = document.getElementById("btnNext");

  btnPrevious.disabled = reviewData.currentQuestion === 0;
  btnNext.disabled =
    reviewData.currentQuestion === reviewData.questions.length - 1;

  // Update button text for last question
  if (reviewData.currentQuestion === reviewData.questions.length - 1) {
    btnNext.querySelector("span:last-child").textContent = "Finish";
  } else {
    btnNext.querySelector("span:last-child").textContent = "Next";
  }
}

// Navigate to previous question
function previousQuestion() {
  if (reviewData.currentQuestion > 0) {
    reviewData.currentQuestion--;
    displayQuestion();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

// Navigate to next question
function nextQuestion() {
  if (reviewData.currentQuestion < reviewData.questions.length - 1) {
    reviewData.currentQuestion++;
    displayQuestion();
    window.scrollTo({ top: 0, behavior: "smooth" });
  } else {
    finishReview();
  }
}

// Confirm exit
function confirmExit() {
  UIUtils.showDialog(
    "question",
    "Exit Review?",
    "Are you sure you want to exit the review?",
    () => {
      finishReview();
    }
  );
}

// Finish review and return to dashboard
function finishReview() {
  localStorage.removeItem("reviewData");
  window.location.href = "/student/student-dashboard.html";
}

// Keyboard navigation
document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") {
    previousQuestion();
  } else if (e.key === "ArrowRight") {
    nextQuestion();
  } else if (e.key === "Escape") {
    confirmExit();
  }
});
