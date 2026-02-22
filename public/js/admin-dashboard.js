// ===================================
// Admin Dashboard JavaScript (IMPROVED)
// ===================================

document.addEventListener("DOMContentLoaded", () => {
  // Check admin authentication
  if (!AuthUtils.requireAuth("admin")) return;

  loadPendingRequests();
  loadDashboardStatistics();
});

// ===================================
// LOAD PENDING SCHOOL REQUESTS
// ===================================
async function loadPendingRequests() {
  try {
    const { response, data } = await APIUtils.get("/api/admin/schools/pending");

    if (response.ok) {
      displayPendingRequests(data.schools || []);
    }
  } catch (error) {
    console.error("Error loading pending requests:", error);
  }
}

// ===================================
// DISPLAY PENDING REQUESTS
// ===================================
function displayPendingRequests(schools) {
  const container = document.querySelector(".requests-list");
  if (!schools || schools.length === 0) {
    container.innerHTML =
      '<p class="text-center text-muted">No pending requests</p>';
    return;
  }

  container.innerHTML = schools
    .map(
      (school) => `
    <div class="request-card" data-id="${school.id}">
      <img src="${school.logo || "/images/default-school.png"}" 
           alt="${ValidationUtils.sanitize(school.schoolName)}" 
           class="school-image"
           onerror="this.src='/images/default-school.png'">
      <div class="request-info">
        <p class="school-name">${ValidationUtils.sanitize(
          school.schoolName
        )}</p>
        <p class="student-count">${school.expectedStudents || 0} students</p>
        <p style="font-size: 0.75rem; color: var(--text-muted); margin-top: 0.25rem;">
          ${ValidationUtils.sanitize(school.adminName)}
        </p>
      </div>
      <div style="display: flex; gap: 0.5rem;">
        <button class="btn-icon btn-approve" onclick="approveSchool(${
          school.id
        })" title="Approve">
          <span class="material-symbols-outlined">check_circle</span>
        </button>
        <button class="btn-icon btn-reject" onclick="rejectSchool(${
          school.id
        })" title="Reject">
          <span class="material-symbols-outlined">cancel</span>
        </button>
        <button class="btn-icon" onclick="viewSchoolDetails(${
          school.id
        })" title="View Details">
          <span class="material-symbols-outlined">visibility</span>
        </button>
      </div>
    </div>
  `
    )
    .join("");
}

// ===================================
// APPROVE SCHOOL
// ===================================
async function approveSchool(schoolId) {
  if (
    !(await UIUtils.confirm(
      "Approve this school registration? They will receive access immediately."
    ))
  ) {
    return;
  }

  try {
    const { response, data } = await APIUtils.post(
      `/api/admin/schools/${schoolId}/approve`
    );

    if (response.ok) {
      UIUtils.showToast("School approved successfully!", "success");
      loadPendingRequests();
      loadDashboardStatistics();
    } else {
      UIUtils.showToast(data.message || "Failed to approve school", "error");
    }
  } catch (error) {
    console.error("Error approving school:", error);
    UIUtils.showToast("Network error. Please try again.", "error");
  }
}

// ===================================
// REJECT SCHOOL
// ===================================
async function rejectSchool(schoolId) {
  const reason = prompt(
    "Please enter rejection reason (this will be sent to the school):"
  );

  if (!reason || !reason.trim()) {
    UIUtils.showToast("Rejection reason is required", "error");
    return;
  }

  try {
    const { response, data } = await APIUtils.post(
      `/api/admin/schools/${schoolId}/reject`,
      {
        reason: ValidationUtils.sanitize(reason),
      }
    );

    if (response.ok) {
      UIUtils.showToast("School request rejected", "success");
      loadPendingRequests();
      loadDashboardStatistics();
    } else {
      UIUtils.showToast(data.message || "Failed to reject school", "error");
    }
  } catch (error) {
    console.error("Error rejecting school:", error);
    UIUtils.showToast("Network error. Please try again.", "error");
  }
}

// ===================================
// VIEW SCHOOL DETAILS
// ===================================
async function viewSchoolDetails(schoolId) {
  try {
    const { response, data } = await APIUtils.get(
      `/api/admin/schools/${schoolId}`
    );

    console.log("data");

    if (response.ok) {
      displaySchoolDetailsModal(data.school);
    }
  } catch (error) {
    console.error("Error loading school details:", error);
    UIUtils.showToast("Failed to load school details", "error");
  }
}

// ===================================
// DISPLAY SCHOOL DETAILS MODAL
// ===================================
function displaySchoolDetailsModal(school) {
  const modal = document.createElement("div");
  modal.className = "modal active";
  modal.id = "schoolDetailsModal";

  modal.innerHTML = `
    <div class="modal-content large">
      <div class="modal-header">
        <h3 class="modal-title">School Details</h3>
        <button class="btn-close-modal" onclick="closeSchoolDetailsModal()">
          <span class="material-symbols-outlined">close</span>
        </button>
      </div>
      <div class="modal-body">
        <div class="details-grid">
          <div class="detail-item">
            <span class="detail-label">School Name:</span>
            <span class="detail-value">${ValidationUtils.sanitize(
              school.schoolName
            )}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Address:</span>
            <span class="detail-value">${ValidationUtils.sanitize(
              school.schoolAddress
            )}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Email:</span>
            <span class="detail-value">${school.schoolEmail}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Phone:</span>
            <span class="detail-value">${school.schoolPhone || "N/A"}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Administrator:</span>
            <span class="detail-value">${ValidationUtils.sanitize(
              school.adminName
            )}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Admin Email:</span>
            <span class="detail-value">${school.adminEmail}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Admin Phone:</span>
            <span class="detail-value">${school.adminPhone || "N/A"}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Expected Students:</span>
            <span class="detail-value">${school.expectedStudents || 0}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Registration Date:</span>
            <span class="detail-value">${formatDate(school.createdAt)}</span>
          </div>
        </div>
        ${
          school.status === "pending"
            ? `
        <div style="margin-top: 1.5rem; display: flex; gap: 1rem;">
          <button class="btn-primary" style="flex: 1;" onclick="approveSchool(${school.id}); closeSchoolDetailsModal();">
            Approve School
          </button>
          <button class="btn-secondary" style="flex: 1;" onclick="rejectSchool(${school.id}); closeSchoolDetailsModal();">
            Reject School
          </button>
        </div>
        `
            : ""
        }
      </div>
    </div>
  `;

  document.body.appendChild(modal);
}

// ===================================
// CLOSE SCHOOL DETAILS MODAL
// ===================================
function closeSchoolDetailsModal() {
  const modal = document.getElementById("schoolDetailsModal");
  if (modal) {
    modal.remove();
  }
}

// ===================================
// LOAD DASHBOARD STATISTICS
// ===================================
async function loadDashboardStatistics() {
  try {
    const { response, data } = await APIUtils.get("/api/admin/statistics");

    if (response.ok) {
      updateDashboardStats(data.stats);
    }
  } catch (error) {
    console.error("Error loading statistics:", error);
  }
}

// ===================================
// UPDATE DASHBOARD STATISTICS
// ===================================
function updateDashboardStats(stats) {
  // You can add stat cards to the dashboard HTML and update them here
  const { totalSchools, approvedSchools, pendingSchools, totalStudents } =
    stats;
  document.getElementById("totalSchools").textContent = totalSchools;
  document.getElementById("approvedSchools").textContent = approvedSchools;
  document.getElementById("pendingSchools").textContent = pendingSchools;
  document.getElementById("totalStudents").textContent = totalStudents;
}

// ===================================
// QUICK ACTIONS
// ===================================
function generateCodes() {
  window.location.href = "/admin/manage-codes.html";
}

function manageCodes() {
  window.location.href = "/admin/manage-codes.html";
}

function manageStudents() {
  window.location.href = "/admin/manage-students.html";
}

function manageSchools() {
  window.location.href = "/admin/manage-schools.html";
}

function viewSubscriptions() {
  window.location.href = "/admin/manage-subscriptions.html";
}

// ===================================
// TOGGLE MENU
// ===================================
function toggleMenu() {
  const existingMenu = document.getElementById("adminMenu");
  if (existingMenu) {
    existingMenu.remove();
    return;
  }

  const user = AuthUtils.getUser();

  const menu = document.createElement("div");
  menu.id = "adminMenu";
  menu.className = "modal active";
  menu.style.alignItems = "flex-start";

  menu.innerHTML = `
    <div class="modal-content" style="max-width: 300px; margin: 0; margin-right: auto; height: 100vh; border-radius: 0;">
      <div class="modal-header">
        <h3 class="modal-title">Admin Menu</h3>
        <button class="btn-close-modal" onclick="toggleMenu()">
          <span class="material-symbols-outlined">close</span>
        </button>
      </div>
      <div class="modal-body" style="padding: 1rem;">
        <div style="padding: 1rem; background: var(--primary-light); border-radius: var(--radius-md); margin-bottom: 1rem;">
          <p style="font-weight: 600; color: var(--fg);">Administrator</p>
          <p style="font-size: 0.875rem; color: var(--text-muted);">${
            user.email || "admin@veetech.com"
          }</p>
        </div>
        
        <div style="display: flex; flex-direction: column; gap: 0.5rem;">
          <a href="/admin/dashboard.html" class="settings-item">
            <span class="material-symbols-outlined">home</span>
            <span>Dashboard</span>
          </a>
          <a href="/admin/manage-schools.html" class="settings-item">
            <span class="material-symbols-outlined">school</span>
            <span>Manage Schools</span>
          </a>
          <a href="/admin/manage-codes.html" class="settings-item">
            <span class="material-symbols-outlined">code</span>
            <span>Manage Codes</span>
          </a>
          <a href="/admin/manage-students.html" class="settings-item">
            <span class="material-symbols-outlined">group</span>
            <span>Manage Students</span>
          </a>
          <a href="/admin/settings.html" class="settings-item">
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
  if (confirm("Are you sure you want to logout?")) {
    AuthUtils.logout();
  }
}
