// ===================================
// School Dashboard JavaScript
// ===================================

document.addEventListener("DOMContentLoaded", () => {
  checkSchoolAuth();
  loadSubscriptionInfo();
  loadStudents();
  loadProfile();
});

// ===================================
// LOAD SCHOOL PROFILE DATA (NEW)
// ===================================
async function loadProfile() {
  try {
    const response = await fetch("/api/schools/profile", {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });

    if (response.ok) {
      const data = await response.json();
      const school = data.school;

      // Update welcome section
      updateWelcomeSection(school);

      // Update wallet display
      updateWalletDisplay(school.walletBalance);

      // Update school info display
      updateSchoolInfo(school);
    } else {
      console.error("Failed to load school profile data");
    }
  } catch (error) {
    console.error("Error loading profile:", error);
  }
}

// ===================================
// UPDATE WELCOME SECTION (NEW)
// ===================================
function updateWelcomeSection(school) {
  const welcomeTitle = document.getElementById("welcomeTitle");
  const schoolName = school.schoolName || "School";
  welcomeTitle.textContent = `Welcome back, ${schoolName}!`;
}

// ===================================
// UPDATE WALLET DISPLAY (NEW)
// ===================================
function updateWalletDisplay(balance) {
  const walletElement = document.getElementById("walletAmount");
  if (walletElement) {
    const amount = parseFloat(balance || 0);
    walletElement.textContent = `₦${amount.toFixed(2)}`;
  }
}

// ===================================
// UPDATE SCHOOL INFO (NEW)
// ===================================
function updateSchoolInfo(school) {
  const schoolInfoElement = document.getElementById("schoolInfo");
  if (schoolInfoElement) {
    schoolInfoElement.textContent = school.schoolName;
  }
}

// Check school authentication
function checkSchoolAuth() {
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  if (!token || user.role !== "school") {
    window.location.href = "/school/login.html";
    return false;
  }
  return true;
}

// Load subscription information
async function loadSubscriptionInfo() {
  try {
    const response = await fetch("/api/schools/subscription", {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });

    if (response.ok) {
      const data = await response.json();
      displaySubscriptionInfo(data.data);
    }
  } catch (error) {
    console.error("Error loading subscription info:", error);
  }
}

function capitalizeFirstLetter(str) {
  if (!str) return ""; // Handle empty string or null
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// Display subscription information
function displaySubscriptionInfo(data) {
  const statusElement = document.querySelector(".status-active");
  const expiryElement = document.querySelector(
    ".info-card:nth-child(2) .card-value"
  );
  const totalStudentsElement = document.querySelector(
    ".info-card:nth-child(3) .card-value"
  );
  const registeredElement = document.querySelector(
    ".info-card:nth-child(4) .card-value"
  );

  if (statusElement) {
    statusElement.textContent =
      capitalizeFirstLetter(data.status) || "Inactive";
    statusElement.style.color =
      data.status === "active" ? "#10b981" : "#ef4444";
  }

  if (expiryElement) {
    expiryElement.textContent = data.expiryDate
      ? new Date(data.expiryDate).toDateString()
      : "No active subscription";
  }

  if (totalStudentsElement) {
    totalStudentsElement.textContent = data.totalStudents || "0";
  }

  if (registeredElement) {
    registeredElement.textContent = data.registeredStudents || "0";
  }
}

// Load students list
async function loadStudents() {
  try {
    const response = await fetch("/api/schools/students", {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });

    if (response.ok) {
      const data = await response.json();
      displayStudents(data.data);
    }
  } catch (error) {
    console.error("Error loading students:", error);
  }
}

// Display students
function displayStudents(students) {
  const container = document.querySelector(".students-list");

  if (!students || students.length === 0) {
    container.innerHTML =
      '<p class="text-muted text-center">No students registered yet</p>';
    return;
  }

  container.innerHTML = students
    .map(
      (student) => `
        <div class="student-card" data-id="${student.id}">
            <img src="${
              student.avatar ||
              "https://lh3.googleusercontent.com/aida-public/AB6AXuC_uCHEcJKSURlWSSELBEd99M_xOc2A8rHiIXyJ_2V8SgHERXwGWfZhMtyz8Z7qChmy6qFlWvvQ7GXW-v_qhikyxtGnaKluB7Mr6BBC9PYbUrSC_mb5I_RVmAzxzLX-Z573J4vlmjH_pTO8RkAseITXk-YqyaMXshp-FF9cta4EK40YLUMMT80Py4NjQvFu_xLv72DCiWjpBkJ_3UvgY7a5H3fZbfYq5CyL6t8yc5nRnZiRIOES64DYqAhWnZkDvqfbzMEIsH8E3xTi"
            }" 
                 alt="${student.fullName}" 
                 class="student-avatar">
            <div class="student-info">
                <p class="student-name">${student.fullName}</p>
                <div class="student-meta">
                  <p class="student-grade">${student.grade || "N/A"}</p>
                  <p class="student-exams">
                    <span class="material-symbols-outlined" style="font-size: 14px; vertical-align: middle;">history_edu</span>
                    ${student.examCount || 0} Exams
                  </p>
                </div>
            </div>
            <button class="btn-delete" onclick="deleteStudent(${student.id})">
                <span class="material-symbols-outlined">delete</span>
            </button>
        </div>
    `
    )
    .join("");
}

// Register new student
function registerStudent() {
  window.location.href = "/school/register-student.html";
}

// Delete student
async function deleteStudent(studentId) {
  UIUtils.showDialog(
    "warning",
    "Confirm Deletion",
    "Are you sure you want to delete this student? This action cannot be undone.",
    deleteStudentApi
  );

  //   if (
  //     !confirm(
  //       "Are you sure you want to delete this student? This action cannot be undone."
  //     )
  //   ) {
  //     return;
  //   }

  // delete student
  async function deleteStudentApi() {
    try {
      const response = await fetch(`/api/schools/students/${studentId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      if (response.ok) {
        CoolAlert.show("Deleted!", "Student has been deleted.", "success");
        loadStudents(); // Reload the list
      } else {
        const data = await response.json();
        CoolAlert.show("Failed to delete student!", data.message, "info");
      }
    } catch (error) {
      console.error("Error deleting student:", error);
      alert("An error occurred. Please try again.");
    }
  }
}

// Toggle menu
function toggleMenu() {
  const menu = document.getElementById("sideMenu");
  if (menu) {
    menu.classList.toggle("active");
  }
}
