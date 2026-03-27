// ===================================
// Student Dashboard JavaScript (IMPROVED)
// ===================================

document.addEventListener("DOMContentLoaded", async () => {
  // Check authentication
  if (!AuthUtils.requireAuth("student")) return;

  await loadAccountStatus();
  await checkExamAccess();
  await loadProfile();
});

// ===================================
// LOAD STUDENT PROFILE DATA (UPDATED)
// ===================================
async function loadProfile() {
  try {
    const { response, data } = await APIUtils.get("/api/students/profile");

    if (response.ok) {
      const student = data.student;
      sessionStorage.setItem("studentProfile", JSON.stringify(student));

      // Update welcome section
      updateWelcomeSection(student);

      // Update wallet display
      updateWalletDisplay(student.wallet);

      // Update school info display
      updateSchoolInfo(student);

      // Show/hide subscription button based on accessSource
      if (student.accessSource === "individual") {
        document.getElementById("subscriptionBtn").style.display = "flex";
        document.getElementById("school-subscription-card").style.display =
          "none";
      } else {
        document.getElementById("subscriptionBtn").style.display = "none";
      }
    } else {
      UIUtils.showToast(
        "error",
        "Error",
        "Failed to load student profile data"
      );
    }
  } catch (error) {
    console.error("Error loading profile:", error);
    UIUtils.showToast("error", "Network Error", "Failed to load profile data");
  }
}

// ===================================
// UPDATE WELCOME SECTION
// ===================================
function updateWelcomeSection(student) {
  const welcomeTitle = document.getElementById("welcomeTitle");
  const fullName = student.fullName || "Student";
  const firstName = fullName.split(" ")[0];

  welcomeTitle.textContent = `Welcome back, ${firstName}!`;
}

// ===================================
// UPDATE WALLET DISPLAY
// ===================================
function updateWalletDisplay(balance) {
  const walletElement = document.getElementById("walletAmount");
  if (walletElement) {
    const amount = parseFloat(balance || 0);
    walletElement.textContent = `₦${amount.toFixed(2)}`;

    // Add animation class
    walletElement.classList.add("updated");
    setTimeout(() => {
      walletElement.classList.remove("updated");
    }, 300);

    // Add color coding based on balance
    if (amount < 500) {
      walletElement.style.color = "white";
      walletElement.style.opacity = "0.9";
    } else if (amount < 2000) {
      walletElement.style.color = "white";
      walletElement.style.opacity = "0.95";
    } else {
      walletElement.style.color = "white";
      walletElement.style.opacity = "1";
    }
  }
}

// ===================================
// UPDATE SCHOOL INFO
// ===================================
function updateSchoolInfo(student) {
  const schoolInfoElement = document.getElementById("schoolInfo");
  const welcomeSubtitle = document.getElementById("welcomeSubtitle");

  if (schoolInfoElement) {
    if (student.accessSource === "school" && student.School) {
      schoolInfoElement.textContent = student.School.schoolName;
      welcomeSubtitle.querySelector(".material-symbols-outlined").textContent =
        "business";
    } else {
      schoolInfoElement.textContent = "Individual Student";
      welcomeSubtitle.querySelector(".material-symbols-outlined").textContent =
        "person";
    }
  }
}

// ===================================
// TOP UP WALLET
// ===================================
function topupWallet() {
  UIUtils.showToast(
    "info",
    "Coming Soon",
    "Wallet top-up feature will be available soon. Please contact support for assistance."
  );
}

// ===================================
// LOAD ACCOUNT STATUS
// ===================================
async function loadAccountStatus() {
  try {
    const { response, data } = await APIUtils.get("/api/students/status");
    if (response.ok) {
      updateStatusUI(data);
    }
  } catch (error) {
    console.error("Error loading account status:", error);
  }
}

// ===================================
// UPDATE STATUS UI
// ===================================
function updateStatusUI({ data }) {
  // Update school subscription card
  const schoolCard = document.getElementById("school-subscription-card");
  if (schoolCard && data.schoolSubscription) {
    const statusValue = schoolCard.querySelector(".status-value");

    if (data.schoolSubscription.isActive) {
      statusValue.textContent = `Expires on ${formatDate(
        data.schoolSubscription.expiryDate
      )}`;
      statusValue.style.color = "#10b981";
    } else {
      statusValue.textContent = "No active subscription";
      statusValue.style.color = "#ef4444";
    }
  }

  // Update purchased codes card
  const purchasedCodesElement = document.getElementById("purchasedCodesCount");
  if (purchasedCodesElement) {
    const codeCount = data.purchasedCodes || 0;
    purchasedCodesElement.textContent = `${codeCount} code${
      codeCount !== 1 ? "s" : ""
    } remaining`;

    if (codeCount > 0) {
      purchasedCodesElement.style.color = "#10b981";
    } else {
      purchasedCodesElement.style.color = "#ef4444";
    }
  }

  // Update exam history card
  const historyElement = document.getElementById("examHistoryCount");
  if (historyElement) {
    const count = data.examHistoryCount || 0;
    if (count > 0) {
      historyElement.textContent = `You have taken ${count} exam${
        count !== 1 ? "s" : ""
      }`;
    } else {
      historyElement.textContent = "No exams taken yet";
    }
  }

  // Store access status for exam selection
  sessionStorage.setItem("hasAccess", data.hasAccess ? "true" : "false");
}

// ===================================
// CHECK EXAM ACCESS
// ===================================
async function checkExamAccess() {
  // first check student account type
  const studentProfile = JSON.parse(
    sessionStorage.getItem("studentProfile") || "{}"
  );

  if (studentProfile.accessSource === "individual") {
    // school students have access by default
    sessionStorage.setItem("hasAccess", "true");
    return;
  }

  const hasAccess = sessionStorage.getItem("hasAccess") === "true";

  if (!hasAccess) {
    // Disable exam selection buttons
    const examButtons = document.querySelectorAll(".btn-select");
    examButtons.forEach((btn) => {
      btn.disabled = true;
      btn.textContent = "No Access";
      btn.style.backgroundColor = "#6b7280";
      btn.onclick = () => {
        UIUtils.showToast(
          "error",
          "No Access",
          "You need an active subscription or access code to take exams"
        );
      };
    });
  }
}

// ===================================
// SELECT EXAM
// ===================================
async function selectExam(examType) {
  // Check if user has access
  const hasAccess = sessionStorage.getItem("hasAccess") === "true";

  if (!hasAccess) {
    UIUtils.showToast(
      "error",
      "No Access",
      "You need an active subscription or access code to access exams"
    );
    return;
  }

  // Store exam type
  localStorage.setItem("examType", examType);

  if (examType === "jamb") {
    // For JAMB, show 4-subject selection
    showJAMBSubjectSelection();
  } else if (examType === "waec") {
    // For WAEC, show single subject selection
    showWAECSubjectSelection();
  }
}

// ===================================
// JAMB SUBJECT SELECTION (4 SUBJECTS)
// ===================================
function showJAMBSubjectSelection() {
  const subjects = [
    "English Language",
    "Mathematics",
    "Physics",
    "Chemistry",
    "Biology",
    "Economics",
    "Government",
    "Literature in English",
    "Commerce",
    "Accounting",
    "CRK",
    "Geography",
  ];

  // Create modal for 4-subject selection
  const modal = createJAMBSubjectSelectionModal(subjects);
  document.body.appendChild(modal);
}

// ===================================
// WAEC SUBJECT SELECTION (1 SUBJECT)
// ===================================
function showWAECSubjectSelection() {
  const subjects = [
    "Mathematics",
    "English Language",
    "Physics",
    "Chemistry",
    "Biology",
    "Economics",
    "Government",
    "Literature in English",
    "Geography",
    "Commerce",
  ];

  const modal = createWAECSubjectSelectionModal(subjects);
  document.body.appendChild(modal);
}

// ===================================
// CREATE JAMB SUBJECT SELECTION MODAL (4 SUBJECTS)
// ===================================
function createJAMBSubjectSelectionModal(subjects) {
  const modal = document.createElement("div");
  modal.className = "modal active";
  modal.id = "jambSubjectModal";

  const selectedSubjects = [];

  const subjectOptions = subjects
    .map((subject) => {
      const subjectId = subject.toLowerCase().replace(/\s+/g, "-");
      return `
        <div class="option-item jamb-option" 
             data-subject="${subject}"
             data-subject-id="${subjectId}"
             tabindex="0"
             role="button"
             aria-label="Select ${subject}">
          <div class="option-checkbox">
            <span class="checkbox-icon material-symbols-outlined">check</span>
          </div>
          <span class="option-text">${subject}</span>
        </div>
      `;
    })
    .join("");

  modal.innerHTML = `
    <div class="modal-content">
      <div class="modal-header">
        <div>
          <h3 class="modal-title">Select 4 Subjects for JAMB</h3>
          <p class="modal-subtitle">Choose exactly 4 subjects for your exam</p>
        </div>
        <button class="btn-close-modal" 
                onclick="closeJAMBSubjectModal()" 
                aria-label="Close modal">
          <span class="material-symbols-outlined">close</span>
        </button>
      </div>
      <div class="modal-body">
        <!-- Year Selection -->
        <div style="margin-bottom: 1.5rem;">
          <label for="examYear" style="display: block; font-size: 0.875rem; font-weight: 600; color: var(--text-muted); margin-bottom: 0.5rem;">Select Exam Year</label>
          <select id="examYear" class="form-input" style="width: 100%; padding: 0.75rem; border-radius: var(--radius-md); border: 2px solid var(--border); background: var(--bg); font-family: inherit; font-size: 1rem;">
            ${Array.from({length: 16}, (_, i) => 2024 - i).map(year => `<option value="${year}">${year}</option>`).join('')}
          </select>
        </div>

        <div class="selected-subjects-bar" id="selectedSubjectsBar">
          <div class="selected-count">
            <span class="material-symbols-outlined">checklist</span>
            <span id="selectedCount">0/4 selected</span>
          </div>
          <div class="selected-subjects-list" id="selectedSubjectsList"></div>
        </div>
        <div class="subject-options">
          ${subjectOptions}
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn-continue-jamb" 
                id="btnContinueJAMB" 
                disabled
                onclick="continueWithJAMBSubjects()">
          <span>Continue</span>
          <span class="material-symbols-outlined">arrow_forward</span>
        </button>
      </div>
    </div>
  `;

  // Add click handlers for subject selection
  setTimeout(() => {
    const options = modal.querySelectorAll(".jamb-option");
    options.forEach((option) => {
      option.addEventListener("click", () => {
        toggleJAMBSubject(option);
      });

      // Keyboard support
      option.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggleJAMBSubject(option);
        }
      });
    });
  }, 100);

  // Close on outside click
  modal.addEventListener("click", (e) => {
    if (e.target === modal) {
      closeJAMBSubjectModal();
    }
  });

  // ESC key support
  const handleEscape = (e) => {
    if (e.key === "Escape") {
      closeJAMBSubjectModal();
      document.removeEventListener("keydown", handleEscape);
    }
  };
  document.addEventListener("keydown", handleEscape);

  return modal;
}

// ===================================
// TOGGLE JAMB SUBJECT SELECTION
// ===================================
function toggleJAMBSubject(optionElement) {
  const subject = optionElement.dataset.subject;
  const selectedSubjects = getSelectedJAMBSubjects();

  if (optionElement.classList.contains("selected")) {
    // Deselect
    optionElement.classList.remove("selected");
  } else {
    // Select only if less than 4 are selected
    if (selectedSubjects.length < 4) {
      optionElement.classList.add("selected");
    } else {
      UIUtils.showToast(
        "info",
        "Maximum Reached",
        "You can only select 4 subjects for JAMB"
      );
      return;
    }
  }

  updateJAMBSelectionUI();
}

// ===================================
// GET SELECTED JAMB SUBJECTS
// ===================================
function getSelectedJAMBSubjects() {
  const selected = document.querySelectorAll(".jamb-option.selected");
  return Array.from(selected).map((el) => el.dataset.subject);
}

// ===================================
// UPDATE JAMB SELECTION UI
// ===================================
function updateJAMBSelectionUI() {
  const selectedSubjects = getSelectedJAMBSubjects();
  const countElement = document.getElementById("selectedCount");
  const listElement = document.getElementById("selectedSubjectsList");
  const continueBtn = document.getElementById("btnContinueJAMB");

  // Update count
  countElement.textContent = `${selectedSubjects.length}/4 selected`;

  // Update list
  if (selectedSubjects.length > 0) {
    listElement.innerHTML = selectedSubjects
      .map(
        (subject) => `
        <span class="selected-subject-chip">${subject}</span>
      `
      )
      .join("");
  } else {
    listElement.innerHTML = "";
  }

  // Enable/disable continue button
  if (selectedSubjects.length === 4) {
    continueBtn.disabled = false;
    continueBtn.classList.add("enabled");
  } else {
    continueBtn.disabled = true;
    continueBtn.classList.remove("enabled");
  }
}

// ===================================
// CONTINUE WITH JAMB SUBJECTS
// ===================================
function continueWithJAMBSubjects() {
  const selectedSubjects = getSelectedJAMBSubjects();
  const selectedYear = document.getElementById("examYear").value;

  if (selectedSubjects.length !== 4) {
    UIUtils.showToast(
      "warning",
      "Incomplete Selection",
      "Please select exactly 4 subjects"
    );
    return;
  }

  // Store selected subjects
  localStorage.setItem("examSubjects", JSON.stringify(selectedSubjects));
  localStorage.setItem("examType", "jamb");
  localStorage.setItem("examYear", selectedYear);

  closeJAMBSubjectModal();

  // Navigate to exam instructions
  const subjectsParam = selectedSubjects.map(encodeURIComponent).join(",");
  window.location.href = `/student/exam-instructions.html?type=jamb&subjects=${subjectsParam}&year=${selectedYear}`;
}

// ===================================
// CLOSE JAMB SUBJECT MODAL
// ===================================
function closeJAMBSubjectModal() {
  const modal = document.getElementById("jambSubjectModal");
  if (modal) {
    modal.style.animation = "modalFadeOut 200ms ease-out";
    setTimeout(() => {
      modal.remove();
    }, 200);
  }
}

// ===================================
// CREATE WAEC SUBJECT SELECTION MODAL (1 SUBJECT)
// ===================================
function createWAECSubjectSelectionModal(subjects) {
  const modal = document.createElement("div");
  modal.className = "modal active";
  modal.id = "waecSubjectModal";

  const subjectOptions = subjects
    .map((subject) => {
      const subjectId = subject.toLowerCase().replace(/\s+/g, "-");
      return `
        <div class="option-item" 
             onclick="selectWAECSubject('${subject}')"
             tabindex="0"
             role="button"
             aria-label="Select ${subject}"
             data-subject="${subject}">
          <div class="option-radio"></div>
          <span class="option-text">${subject}</span>
        </div>
      `;
    })
    .join("");

  modal.innerHTML = `
    <div class="modal-content">
      <div class="modal-header">
        <h3 class="modal-title">Select Subject for WAEC</h3>
        <button class="btn-close-modal" 
                onclick="closeWAECSubjectModal()" 
                aria-label="Close modal">
          <span class="material-symbols-outlined">close</span>
        </button>
      </div>
      <div class="modal-body">
        <p>Choose the year and subject you want to practice for your WAEC examination:</p>
        
        <!-- Year Selection -->
        <div style="margin-bottom: 1.5rem;">
          <label for="examYear" style="display: block; font-size: 0.875rem; font-weight: 600; color: var(--text-muted); margin-bottom: 0.5rem;">Select Exam Year</label>
          <select id="examYear" class="form-input" style="width: 100%; padding: 0.75rem; border-radius: var(--radius-md); border: 2px solid var(--border); background: var(--bg); font-family: inherit; font-size: 1rem;">
            ${Array.from({length: 16}, (_, i) => 2024 - i).map(year => `<option value="${year}">${year}</option>`).join('')}
          </select>
        </div>

        <div class="subject-options">
          ${subjectOptions}
        </div>
      </div>
    </div>
  `;

  // Close on outside click
  modal.addEventListener("click", (e) => {
    if (e.target === modal) {
      closeWAECSubjectModal();
    }
  });

  // ESC key support
  const handleEscape = (e) => {
    if (e.key === "Escape") {
      closeWAECSubjectModal();
      document.removeEventListener("keydown", handleEscape);
    }
  };
  document.addEventListener("keydown", handleEscape);

  // Keyboard navigation
  setTimeout(() => {
    const options = modal.querySelectorAll(".option-item");
    options.forEach((option) => {
      option.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          option.click();
        }
      });
    });
  }, 100);

  return modal;
}

// ===================================
// SELECT WAEC SUBJECT AND PROCEED
// ===================================
function selectWAECSubject(subject) {
  const selectedYear = document.getElementById("examYear").value;
  const clickedOption = document.querySelector(
    `.option-item[data-subject="${subject}"]`
  );

  if (clickedOption) {
    // Visual feedback
    clickedOption.style.transform = "scale(0.95)";
    clickedOption.style.backgroundColor = "var(--primary)";
    clickedOption.querySelector(".option-text").style.color = "white";

    const radio = clickedOption.querySelector(".option-radio");
    radio.style.borderColor = "white";
    radio.style.backgroundColor = "white";
  }

  // Store data
  localStorage.setItem("examSubject", subject);
  localStorage.setItem("examType", "waec");
  localStorage.setItem("examYear", selectedYear);

  // Delay navigation for smooth transition
  setTimeout(() => {
    closeWAECSubjectModal();
    setTimeout(() => {
      window.location.href = `/student/exam-instructions.html?type=waec&subject=${encodeURIComponent(
        subject
      )}&year=${selectedYear}`;
    }, 300);
  }, 400);
}

// ===================================
// CLOSE WAEC SUBJECT MODAL
// ===================================
function closeWAECSubjectModal() {
  const modal = document.getElementById("waecSubjectModal");
  if (modal) {
    modal.style.animation = "modalFadeOut 200ms ease-out";
    setTimeout(() => {
      modal.remove();
    }, 200);
  }
}

// ===================================
// TOGGLE MENU (UPDATED)
// ===================================
function toggleMenu() {
  // Create side menu modal
  const existingMenu = document.getElementById("sideMenu");
  if (existingMenu) {
    existingMenu.remove();
    return;
  }

  const user = AuthUtils.getUser();
  const studentProfile = JSON.parse(
    sessionStorage.getItem("studentProfile") || "{}"
  );

  const menu = document.createElement("div");
  menu.id = "sideMenu";
  menu.className = "modal active";
  menu.style.alignItems = "flex-start";

  menu.innerHTML = `
    <div class="modal-content" style="max-width: 300px; margin: 0; margin-right: auto; height: 100vh; border-radius: 0;">
      <div class="modal-header">
        <h3 class="modal-title">Menu</h3>
        <button class="btn-close-modal" onclick="toggleMenu()">
          <span class="material-symbols-outlined">close</span>
        </button>
      </div>
      <div class="modal-body" style="padding: 1rem;">
        <div style="padding: 1rem; background: var(--primary-light); border-radius: var(--radius-md); margin-bottom: 1rem;">
          <p style="font-weight: 600; color: var(--fg);">${
            studentProfile.fullName || "Student"
          }</p>
          <p style="font-size: 0.875rem; color: var(--text-muted);">${
            user.email || ""
          }</p>
        </div>
        
        <div style="display: flex; flex-direction: column; gap: 0.5rem;">
          <a href="/student/student-dashboard.html" class="settings-item">
            <span class="material-symbols-outlined">home</span>
            <span>Dashboard</span>
          </a>

          <a href="/leaderboard.html" class="settings-item">
            <span class="material-symbols-outlined">leaderboard</span>
            <span>Leaderboard</span>
          </a>
          
          <a href="/student/student-settings.html" class="settings-item">
            <span class="material-symbols-outlined">settings</span>
            <span>Settings</span>
          </a>
          <div class="settings-divider" style="margin: 1rem 0;"></div>
          <button onclick="logout()" class="settings-item" style="border: none; background: none; width: 100%; text-align: left; color: #ef4444;">
            <span class="material-symbols-outlined">logout</span>
            <span>Logout</span>
          </button>
        </div>
      </div>
    </div>
  `;

  // Close menu when clicking outside
  menu.addEventListener("click", (e) => {
    if (e.target === menu) {
      toggleMenu();
    }
  });

  document.body.appendChild(menu);
}

// ===================================
// UTILITY FUNCTIONS
// ===================================
function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function logout() {
  UIUtils.showDialog(
    "warning",
    "Confirm Logout",
    "Are you sure you want to logout?",
    () => {
      AuthUtils.logout();
    }
  );
}
