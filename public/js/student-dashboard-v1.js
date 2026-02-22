// ===================================
// Student Dashboard JavaScript
// ===================================

document.addEventListener("DOMContentLoaded", () => {
  checkAuth();
  loadAccountStatus();
});

// Check authentication
function checkAuth() {
  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "/login.html";
    return false;
  }
  return true;
}

// Load account status
async function loadAccountStatus() {
  try {
    const response = await fetch("/api/students/status", {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });

    if (response.ok) {
      const data = await response.json();
      updateStatusUI(data);
    }
  } catch (error) {
    console.error("Error loading account status:", error);
  }
}

// Update status UI
function updateStatusUI(data) {
  // Update school subscription if exists
  if (data.schoolSubscription) {
    const schoolCard = document.querySelector(
      ".status-card:first-child .status-value"
    );
    if (schoolCard) {
      schoolCard.textContent = `Expires on ${data.schoolSubscription.expiryDate}`;
    }
  }

  // Update purchased codes if exists
  if (data.purchasedCodes !== undefined) {
    const codesCard = document.querySelector(
      ".status-card:last-child .status-value"
    );
    if (codesCard) {
      codesCard.textContent = `${data.purchasedCodes} code${
        data.purchasedCodes !== 1 ? "s" : ""
      } remaining`;
    }
  }
}

// Select exam
function selectExam(examType) {
  localStorage.setItem("examType", examType);

  if (examType === "jamb") {
    // For JAMB, show subject selection
    showSubjectSelection();
  } else {
    // For WAEC, go directly to instructions
    localStorage.setItem("examSubject", "Mathematics");
    window.location.href = `/student/exam-instructions.html?type=${examType}`;
  }
}

// Show subject selection modal for JAMB
function showSubjectSelection() {
  const subjects = ["English", "Mathematics", "Physics", "Chemistry"];

  // Create modal (simplified - you can enhance this)
  const subject = prompt(
    "Select a subject:\n1. English\n2. Mathematics\n3. Physics\n4. Chemistry"
  );

  if (subject) {
    const subjectIndex = parseInt(subject) - 1;
    if (subjectIndex >= 0 && subjectIndex < subjects.length) {
      localStorage.setItem("examSubject", subjects[subjectIndex]);
      window.location.href = `/student/exam-instructions.html?type=jamb`;
    }
  }
}

// Toggle menu
function toggleMenu() {
  // Implement menu toggle functionality
  alert("Menu functionality to be implemented");
}
