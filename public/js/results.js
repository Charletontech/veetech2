// ===================================
// Results Page JavaScript (FIXED)
// ===================================

let resultData = null;

// Initialize results page
document.addEventListener("DOMContentLoaded", () => {
  // Check authentication
  if (!AuthUtils.requireAuth("student")) return;

  loadResults();
});

// Load results from localStorage
function loadResults() {
  const storedResult = localStorage.getItem("examResult");

  if (!storedResult) {
    UIUtils.showToast(
      "warning",
      "No Results Found",
      "Redirecting to dashboard..."
    );
    setTimeout(() => {
      window.location.href = "/student/student-dashboard.html";
    }, 2000);
    return;
  }

  try {
    resultData = JSON.parse(storedResult);
    console.log("Loaded result data:", resultData);
    displayResults();
  } catch (error) {
    console.error("Error parsing result data:", error);
    UIUtils.showToast("error", "Invalid Data", "Could not load exam results");
    setTimeout(() => {
      window.location.href = "/student/student-dashboard.html";
    }, 2000);
  }
}

// Display results with animation
function displayResults() {
  // Calculate percentage
  const percentage =
    resultData.percentage ||
    Math.round((resultData.correctAnswers / resultData.totalQuestions) * 100);

  // Get student info
  const user = AuthUtils.getUser();
  const studentName =
    user.fullName || user.name || user.email?.split("@")[0] || "Student";

  // Animate score count-up
  animateScore(0, percentage);

  // Update student name
  document.getElementById("studentName").textContent = studentName;

  // Update summary with better formatting
  const correctCount = resultData.correctAnswers || 0;
  const totalCount = resultData.totalQuestions || 0;

  document.getElementById(
    "correctAnswers"
  ).textContent = `${correctCount} out of ${totalCount}`;

  // Show confetti if passed
  if (resultData.passed || percentage >= 50) {
    showConfetti();
  }
}

// Animate score counting up
function animateScore(start, end) {
  const scoreElement = document.getElementById("scorePercentage");
  const duration = 2000; // 2 seconds
  const increment = end / (duration / 16); // 60fps
  let current = start;

  const timer = setInterval(() => {
    current += increment;
    if (current >= end) {
      current = end;
      clearInterval(timer);
    }
    scoreElement.textContent = `${Math.round(current)}%`;
  }, 16);
}

// Show confetti animation
function showConfetti() {
  const confettiContainer = document.querySelector(".confetti-container");
  if (confettiContainer) {
    confettiContainer.style.display = "block";
  }
}

// Review answers
async function reviewAnswers() {
  if (!resultData) {
    UIUtils.showToast("error", "No Data", "Result data not found");
    return;
  }

  console.log("Result data for review:", resultData);

  // Parse questions if they're stored as string
  let questions = resultData.questions;
  if (typeof questions === "string") {
    try {
      questions = JSON.parse(questions);
      console.log("Parsed questions from string:", questions);
    } catch (e) {
      console.error("Error parsing questions:", e);
    }
  }

  // Check if we have questions data
  if (!questions || questions.length === 0) {
    console.error("No questions found. Result data:", resultData);

    // Try to fetch questions from backend if we have resultId
    if (resultData.resultId) {
      try {
        UIUtils.showToast(
          "info",
          "Loading Questions",
          "Fetching question details..."
        );

        const response = await APIUtils.get(
          `/api/exams/results/${resultData.resultId}`
        );

        if (response.response.ok && response.data.result.questions) {
          let fetchedQuestions = response.data.result.questions;

          // Parse if string
          if (typeof fetchedQuestions === "string") {
            fetchedQuestions = JSON.parse(fetchedQuestions);
          }

          questions = fetchedQuestions;
          console.log("Fetched questions from backend:", questions);
        }
      } catch (error) {
        console.error("Error fetching questions:", error);
        UIUtils.showToast(
          "error",
          "No Questions Available",
          "Could not load questions for review"
        );
        return;
      }
    } else {
      UIUtils.showToast(
        "warning",
        "No Questions Available",
        "Questions data is not available for review"
      );
      return;
    }
  }

  // Parse subjects if string (for JAMB)
  let subjects = resultData.subjects;
  if (typeof subjects === "string") {
    try {
      subjects = JSON.parse(subjects);
    } catch (e) {
      console.error("Error parsing subjects:", e);
    }
  }

  // Prepare review data
  const reviewData = {
    examType: resultData.examType,
    subject: resultData.subject,
    subjects: subjects,
    questions: questions,
    totalQuestions: resultData.totalQuestions,
    correctAnswers: resultData.correctAnswers,
    wrongAnswers: resultData.wrongAnswers,
    unanswered: resultData.unanswered,
    currentQuestion: 0,
  };

  console.log("Preparing review data:", reviewData);

  // Store review data for review page
  try {
    localStorage.setItem("reviewData", JSON.stringify(reviewData));
    window.location.href = "/student/review-answers.html";
  } catch (error) {
    console.error("Error storing review data:", error);
    UIUtils.showToast("error", "Storage Error", "Could not save review data");
  }
}

// Go to dashboard
function goToDashboard() {
  if (
    confirm("Are you sure you want to leave? Your results will be cleared.")
  ) {
    localStorage.removeItem("examResult");
    window.location.href = "/student/student-dashboard.html";
  }
}
