// ===================================
// Exam JavaScript (IMPROVED - JAMB & WAEC Support)
// ===================================

let examData = {
  examType: "",
  subject: "", // For WAEC
  subjects: [], // For JAMB (4 subjects)
  questions: [],
  currentQuestion: 0,
  answers: {},
  timeRemaining: 0,
  timerInterval: null,
  duration: 0,
};

const loadingMessages = [
  "Fetching exam questions...",
  "Setting up your exam environment...",
  "Preparing examination interface...",
  "Almost there! Just a moment...",
];

let messageIndex = 0;
const MESSAGE_INTERVAL_MS = 17000; // 15 seconds

function startLoadingMessageSequence() {
  // Clear any existing interval to prevent multiple timers
  if (UIUtils._loadingInterval) {
    clearInterval(UIUtils._loadingInterval);
    UIUtils._loadingInterval = null;
  }

  messageIndex = 0; // Reset index for a new sequence
  UIUtils.setLoadingModalText(loadingMessages[messageIndex]);

  const intervalId = setInterval(() => {
    messageIndex = (messageIndex + 1) % loadingMessages.length;
    UIUtils.setLoadingModalText(loadingMessages[messageIndex]);
  }, MESSAGE_INTERVAL_MS);

  UIUtils.showLoadingModal(loadingMessages[messageIndex], intervalId); // Pass intervalId
}

// Initialize exam from localStorage or URL params
function initExam() {
  const urlParams = new URLSearchParams(window.location.search);
  examData.examType = urlParams.get("type") || localStorage.getItem("examType");
  examData.year =
    urlParams.get("year") ||
    localStorage.getItem("examYear") ||
    new Date().getFullYear();

  if (!examData.examType) {
    window.location.href = "/student/student-dashboard.html";
    return;
  }

  // Handle WAEC (single subject)
  if (examData.examType === "waec") {
    examData.subject =
      urlParams.get("subject") || localStorage.getItem("examSubject");

    if (!examData.subject) {
      window.location.href = "/student/student-dashboard.html";
      return;
    }
  }

  // Handle JAMB (4 subjects)
  if (examData.examType === "jamb") {
    const subjectsParam = urlParams.get("subjects");

    if (subjectsParam) {
      examData.subjects = subjectsParam.split(",").map(decodeURIComponent);
    } else {
      const storedSubjects = localStorage.getItem("examSubjects");
      if (storedSubjects) {
        examData.subjects = JSON.parse(storedSubjects);
      }
    }

    if (!examData.subjects || examData.subjects.length !== 4) {
      window.location.href = "/student/student-dashboard.html";
      return;
    }
  }

  // Load exam configuration
  loadExamConfig();
}

// Load exam configuration
async function loadExamConfig() {
  try {
    const response = await APIUtils.get(
      `/api/exams/config?type=${examData.examType.toLowerCase()}`,
    );

    const config = response.data.config;

    examData.duration = config.duration * 60; // Convert to seconds
    examData.timeRemaining = examData.duration;

    // Update UI if on instructions page
    if (document.getElementById("examType")) {
      updateInstructionsUI(config);
    }
  } catch (error) {
    console.error("Error loading exam config:", error);
    UIUtils.showToast(
      "error",
      "Configuration Error",
      "Failed to load exam configuration. Please try again.",
    );
  }
}

// Update instructions page UI
function updateInstructionsUI(config) {
  document.getElementById("examType").textContent = config.name;
  document.getElementById("examFullName").textContent = config.fullName;
  document.getElementById("examDuration").textContent =
    `${config.duration} minutes`;
  document.getElementById("examQuestions").textContent =
    config.totalQuestions || config.questionsPerSubject;

  // Update subject display based on exam type
  const subjectElement = document.getElementById("examSubject");

  if (examData.examType === "waec") {
    subjectElement.textContent = examData.subject;
  } else if (examData.examType === "jamb") {
    // Create a nice display for 4 subjects
    subjectElement.innerHTML = createJAMBSubjectsDisplay(examData.subjects);
  }

  // Update instructions text based on exam type
  const instructionsText = document.getElementById("examInstructions");
  if (examData.examType === "jamb") {
    instructionsText.textContent = `This JAMB exam contains 4 subjects with ${config.questionsPerSubject} questions each, totaling ${config.totalQuestions} questions. You will have ${config.duration} minutes to complete the exam. Please ensure you have a stable internet connection before starting. Good luck!`;
  } else {
    instructionsText.textContent = `This ${config.name} exam is designed to assess your understanding of ${examData.subject}. You will have ${config.duration} minutes to complete ${config.questionsPerSubject} questions. Please ensure you have a stable internet connection before starting. Good luck!`;
  }
}

// Create JAMB subjects display
function createJAMBSubjectsDisplay(subjects) {
  return `
    <div class="jamb-subjects-grid">
      ${subjects
        .map(
          (subject, index) => `
        <div class="subject-chip">
          <span class="subject-number">${index + 1}</span>
          <span class="subject-name">${subject}</span>
        </div>
      `,
        )
        .join("")}
    </div>
  `;
}

// Start exam
async function initiateExam() {
  UIUtils.showLoadingModal("Preparing your exam...");
  // startLoadingMessageSequence(); // Start the message sequence immediately

  const studentProfile = JSON.parse(sessionStorage.getItem("studentProfile"));
  if (!studentProfile) {
    UIUtils.hideLoadingModal();
    UIUtils.showToast(
      "error",
      "Profile Error",
      "Student profile not found. Please log in again.",
    );
    setTimeout(() => {
      window.location.href = "/login.html";
    }, 2000);
    return;
  }

  if (studentProfile.accessSource === "individual") {
    UIUtils.hideLoadingModal(); // Hide initial loading modal to show dialog
    UIUtils.showDialog(
      "info",
      "Select Exam Access",
      "Do you want to use an access code or an active subscription to unlock this exam?",
      () => {
        // Confirm callback -> Use Access Code
        CoolAlert.show({
          title: "Enter Access Code",
          html: `
           <input id=\"accessCodeInput\"
           type=\"text\"
           placeholder=\"Enter access code\"
           style=\"width: 100%; padding: 10px; font-size: 1rem; border: 1px solid #ccc; border-radius: 4px;\">
          `,
          icon: "info",
          showCancelButton: true,
          confirmButtonText: "Submit",
          cancelButtonText: "Cancel",
        }).then((result) => {
          if (result.isConfirmed) {
            const accessCode = document
              .getElementById("accessCodeInput")
              .value.trim();
            if (!accessCode) {
              CoolAlert.show({
                title: "Error",
                text: "Access code is required",
                icon: "error",
              });
            } else {
              UIUtils.showLoadingModal("Verifying your access code...");
              // Wait a few seconds before starting the illusion
              setTimeout(() => {
                startLoadingMessageSequence();
              }, 5000);
              startExam(accessCode);
            }
          }
        });
      },
      "Use Access Code",
      () => {
        // Cancel callback -> Use Subscription
        UIUtils.showLoadingModal("Checking your subscription status...");
        // Wait a few seconds before starting the illusion
        setTimeout(() => {
          startLoadingMessageSequence();
        }, 5000);
        startExam();
      },
      "Use Subscription",
    );
  } else {
    startExam();
  }
}
async function startExam(accessCode = null) {
  try {
    const requestBody = {
      examType: examData.examType,
      year: examData.year,
    };

    if (accessCode) {
      requestBody.accessCode = accessCode;
    }

    // Add subject/subjects based on exam type
    if (examData.examType === "waec") {
      requestBody.subject = examData.subject;
    } else if (examData.examType === "jamb") {
      requestBody.subjects = examData.subjects;
    }

    console.log("Starting exam with request:", requestBody);

    const response = await APIUtils.post("/api/exams/start", requestBody);

    if (response.response.ok) {
      const { sessionId, questions, examConfig } = response.data;

      // Store ALL exam data including session ID
      examData.questions = questions;
      examData.duration = examConfig.duration * 60;
      examData.timeRemaining = examData.duration;
      examData.sessionId = sessionId; // ✅ Store session ID
      examData.answers = {}; // Initialize answers
      examData.currentQuestion = 0;

      // For JAMB, flatten questions if they come as an object
      if (
        examData.examType === "jamb" &&
        typeof questions === "object" &&
        !Array.isArray(questions)
      ) {
        const flattenedQuestions = [];
        Object.keys(questions).forEach((subjectKey) => {
          const subjectQuestions = questions[subjectKey];
          if (Array.isArray(subjectQuestions)) {
            flattenedQuestions.push(...subjectQuestions);
          }
        });
        examData.questions = flattenedQuestions;
        console.log(`Flattened ${flattenedQuestions.length} JAMB questions`);
      }

      console.log(`Exam started with ${examData.questions.length} questions`);

      localStorage.setItem("examSession", JSON.stringify(examData));

      UIUtils.hideLoadingModal();
      UIUtils.showToast(
        "success",
        "Exam Started",
        "Good luck with your examination!",
      );

      setTimeout(() => {
        window.location.href = "/student/exam-page.html";
      }, 1500);
    } else if (response.status === 403) {
      UIUtils.hideLoadingModal();
      UIUtils.showToast(
        "error",
        "Access Denied",
        response.data.message || "You do not have access to start this exam",
      );
    } else {
      UIUtils.hideLoadingModal();
      UIUtils.showToast(
        "error",
        "Start Failed",
        response.data.message || "Failed to start exam",
      );
    }
  } catch (error) {
    console.error("Error starting exam:", error);
    UIUtils.hideLoadingModal();
    UIUtils.showToast(
      "error",
      "Error",
      "Failed to start exam. Please try again.",
    );
  }
}

// Load exam session
function loadExamSession() {
  const session = localStorage.getItem("examSession");
  if (session) {
    examData = JSON.parse(session);

    // Handle both JAMB (questions object) and WAEC (questions array)
    if (
      examData.examType === "jamb" &&
      typeof examData.questions === "object" &&
      !Array.isArray(examData.questions)
    ) {
      // Flatten JAMB questions from object to array
      const flattenedQuestions = [];
      Object.keys(examData.questions).forEach((subjectKey) => {
        const subjectQuestions = examData.questions[subjectKey];
        if (Array.isArray(subjectQuestions)) {
          flattenedQuestions.push(...subjectQuestions);
        }
      });
      examData.questions = flattenedQuestions;

      console.log(`Flattened ${flattenedQuestions.length} JAMB questions`);
      localStorage.setItem("examSession", JSON.stringify(examData));
    }

    // Validate questions exist
    if (!examData.questions || examData.questions.length === 0) {
      console.error("No questions found in exam session");
      UIUtils.showToast(
        "error",
        "Session Error",
        "Exam questions not found. Please start a new exam.",
      );
      setTimeout(() => {
        window.location.href = "/student/student-dashboard.html";
      }, 2000);
      return;
    }

    console.log(
      `Loaded exam session with ${examData.questions.length} questions`,
    );
    displayQuestion();
    startTimer();
  } else {
    console.error("No exam session found");
    window.location.href = "/student/student-dashboard.html";
  }
}

// Display current question
function displayQuestion() {
  const question = examData.questions[examData.currentQuestion];

  // Update subject title
  if (examData.examType === "waec") {
    document.getElementById("subjectTitle").textContent = examData.subject;
  } else {
    // For JAMB, show which subject the current question belongs to
    const subjectIndex = Math.floor(examData.currentQuestion / 40);
    const currentSubject = examData.subjects[subjectIndex] || "JAMB";
    document.getElementById("subjectTitle").textContent = currentSubject;
  }

  document.getElementById("questionCounter").textContent = `Question ${
    examData.currentQuestion + 1
  } of ${examData.questions.length}`;

  document.getElementById("questionText").textContent =
    question.question || question.text;

  // Update progress bar
  const progress =
    ((examData.currentQuestion + 1) / examData.questions.length) * 100;
  document.getElementById("progressFill").style.width = `${progress}%`;

  // Display options
  const optionsContainer = document.getElementById("optionsContainer");
  optionsContainer.innerHTML = "";

  const options =
    question.options ||
    [
      question.option?.a,
      question.option?.b,
      question.option?.c,
      question.option?.d,
    ].filter(Boolean);

  options.forEach((option, index) => {
    const optionDiv = document.createElement("div");
    optionDiv.className = "option-item";
    if (examData.answers[examData.currentQuestion] === index) {
      optionDiv.classList.add("selected");
    }

    optionDiv.innerHTML = `
      <div class="option-radio"></div>
      <span class="option-text">${option}</span>
    `;

    optionDiv.onclick = () => selectOption(index);
    optionsContainer.appendChild(optionDiv);
  });

  // Update navigation buttons
  document.getElementById("btnPrevious").disabled =
    examData.currentQuestion === 0;
  document.getElementById("btnNext").disabled =
    examData.currentQuestion === examData.questions.length - 1;
}

// Select option
function selectOption(index) {
  examData.answers[examData.currentQuestion] = index;
  localStorage.setItem("examSession", JSON.stringify(examData));
  displayQuestion();
}

// Navigation
function previousQuestion() {
  if (examData.currentQuestion > 0) {
    examData.currentQuestion--;
    displayQuestion();
  }
}

function nextQuestion() {
  if (examData.currentQuestion < examData.questions.length - 1) {
    examData.currentQuestion++;
    displayQuestion();
  }
}

// Timer
function startTimer() {
  examData.timerInterval = setInterval(() => {
    examData.timeRemaining--;

    const minutes = Math.floor(examData.timeRemaining / 60);
    const seconds = examData.timeRemaining % 60;
    const timerText = `${minutes}:${seconds.toString().padStart(2, "0")}`;

    document.getElementById("timerText").textContent = timerText;

    // Change timer color when running low
    const timerBadge = document.getElementById("timerBadge");
    if (examData.timeRemaining <= 300) {
      // 5 minutes
      timerBadge.style.backgroundColor = "#ef4444";
      timerBadge.style.color = "white";
    } else if (examData.timeRemaining <= 600) {
      // 10 minutes
      timerBadge.style.backgroundColor = "#f59e0b";
      timerBadge.style.color = "white";
    }

    // Auto-submit when time is up
    if (examData.timeRemaining <= 0) {
      clearInterval(examData.timerInterval);
      UIUtils.showToast(
        "warning",
        "Time Up!",
        "Your exam will be submitted automatically.",
      );
      setTimeout(() => {
        submitExam();
      }, 2000);
    }

    localStorage.setItem("examSession", JSON.stringify(examData));
  }, 1000);
}

// Confirm submit
function confirmSubmit() {
  const answeredCount = Object.keys(examData.answers).length;
  const totalCount = examData.questions.length;

  document.getElementById("answeredCount").textContent = answeredCount;
  document.getElementById("totalCount").textContent = totalCount;

  const unanswered = totalCount - answeredCount;

  if (unanswered > 0) {
    UIUtils.showDialog(
      "warning",
      "Submit Exam?",
      `You have ${unanswered} unanswered question(s). Are you sure you want to submit?`,
      () => {
        document.getElementById("submitModal").classList.add("active");
      },
    );
  } else {
    document.getElementById("submitModal").classList.add("active");
  }
}

// Submit exam
async function submitExam() {
  clearInterval(examData.timerInterval);

  try {
    // CRITICAL: Send the ORIGINAL questions that were used in the exam
    // along with the user's answers so the backend can mark them correctly
    const submitData = {
      examType: examData.examType,
      answers: examData.answers,
      questions: examData.questions, // ✅ SEND THE ACTUAL QUESTIONS USED
      timeTaken: examData.duration - examData.timeRemaining,
      sessionId: examData.sessionId || null, // Include session ID if available
    };

    // Add subject info
    if (examData.examType === "waec") {
      submitData.subject = examData.subject;
    } else {
      submitData.subjects = examData.subjects;
    }

    console.log("Submitting exam with original questions:", {
      examType: submitData.examType,
      questionsCount: submitData.questions.length,
      answersCount: Object.keys(submitData.answers).length,
    });

    const response = await APIUtils.post("/api/exams/submit", submitData);

    if (response.response.ok) {
      console.log("Backend response:", response.data);

      // Parse questions and subjects if they're JSON strings
      const result = response.data.result;

      if (result.questions && typeof result.questions === "string") {
        try {
          result.questions = JSON.parse(result.questions);
        } catch (e) {
          console.error("Error parsing questions:", e);
        }
      }

      if (result.subjects && typeof result.subjects === "string") {
        try {
          result.subjects = JSON.parse(result.subjects);
        } catch (e) {
          console.error("Error parsing subjects:", e);
        }
      }

      console.log("Processed result with questions:", result);

      // Store the processed result
      localStorage.removeItem("examSession");
      localStorage.setItem("examResult", JSON.stringify(result));

      UIUtils.showToast(
        "success",
        "Exam Submitted",
        "Your exam has been submitted successfully!",
      );

      setTimeout(() => {
        window.location.href = "/student/results.html";
      }, 2000);
    } else {
      UIUtils.showToast(
        "error",
        "Submission Failed",
        response.data.message || "Failed to submit exam",
      );
    }
  } catch (error) {
    console.error("Error submitting exam:", error);
    UIUtils.showToast(
      "error",
      "Submission Error",
      "Failed to submit exam. Please try again.",
    );
  }
}

// Confirm exit
function confirmExit() {
  UIUtils.showDialog(
    "warning",
    "Exit Exam?",
    "Are you sure you want to exit? Your progress will be lost.",
    () => {
      exitExam();
    },
  );
}

function exitExam() {
  clearInterval(examData.timerInterval);
  localStorage.removeItem("examSession");
  window.location.href = "/student/student-dashboard.html";
}

// Modal controls
function closeModal(modalId) {
  document.getElementById(modalId).classList.remove("active");
}

// Go back
function goBack() {
  window.history.back();
}

// Initialize based on current page
document.addEventListener("DOMContentLoaded", () => {
  if (window.location.pathname.includes("exam-instructions")) {
    initExam();
  } else if (
    window.location.pathname.includes("exam-page") ||
    window.location.pathname.includes("exam.html")
  ) {
    loadExamSession();
  }
});
