let currentPage = 1;
let totalPages = 1;
let currentFilter = "all";
let searchQuery = "";

document.addEventListener("DOMContentLoaded", () => {
  loadSchoolsStatistics();
  loadSchools();
});

function goBack() {
  window.history.back();
}

async function loadSchoolsStatistics() {
  try {
    const response = await fetch("/api/admin/schools/statistics", {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });

    if (response.ok) {
      const data = await response.json();
      document.getElementById("totalSchools").textContent = data.total || 0;
      document.getElementById("approvedSchools").textContent =
        data.approved || 0;
      document.getElementById("pendingSchools").textContent = data.pending || 0;
      document.getElementById("totalStudents").textContent =
        data.totalStudents || 0;
    }
  } catch (error) {
    console.error("Error loading statistics:", error);
  }
}

async function loadSchools(page = 1) {
  try {
    const response = await fetch(
      `/api/admin/schools?page=${page}&status=${currentFilter}&search=${searchQuery}`,
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      },
    );

    if (response.ok) {
      const data = await response.json();
      displaySchools(data.schools);
      updatePagination(data.pagination);
    }
  } catch (error) {
    console.error("Error loading schools:", error);
  }
}

function displaySchools(schools) {
  const container = document.getElementById("schoolsList");

  if (!schools || schools.length === 0) {
    container.innerHTML =
      '<p class="text-center text-muted">No schools found</p>';
    return;
  }

  container.innerHTML = schools
    .map(
      (school) => `
                <div class="school-card">
                    <img src="${school.logo || "/images/default-school.png"}" 
                         alt="${school.schoolName}" 
                         class="school-logo">
                    <div class="school-info">
                        <h3 class="school-name">${school.schoolName}</h3>
                        <p class="school-detail">
                            <span class="material-symbols-outlined">mail</span>
                            ${school.schoolEmail}
                        </p>
                        <p class="school-detail">
                            <span class="material-symbols-outlined">person</span>
                            Admin: ${school.adminName}
                        </p>
                        <p class="school-detail">
                            <span class="material-symbols-outlined">groups</span>
                            ${school.registeredStudents}/${
                              school.totalStudents
                            } Students
                        </p>
                    </div>
                    <div class="school-status">
                        <span class="status-badge status-${school.status}">${
                          school.status
                        }</span>
                    </div>
                    <div class="school-actions">
                        <button class="btn-icon" onclick="viewAnalytics(${school.id})" title="View Analytics">
                            <span class="material-symbols-outlined">analytics</span>
                        </button>
                        <button class="btn-icon" onclick="viewSchoolDetails(${
                          school.id
                        })" title="View Details">
                            <span class="material-symbols-outlined">visibility</span>
                        </button>
                        ${
                          school.status === "pending"
                            ? `
                        <button class="btn-icon btn-approve" onclick="approveSchool(${school.id})" title="Approve">
                            <span class="material-symbols-outlined">check_circle</span>
                        </button>
                        <button class="btn-icon btn-reject" onclick="rejectSchool(${school.id})" title="Reject">
                            <span class="material-symbols-outlined">cancel</span>
                        </button>
                        `
                            : ""
                        }
                        ${
                          school.status === "approved"
                            ? `
                        <button class="btn-icon btn-warning" onclick="suspendSchool(${school.id})" title="Suspend">
                            <span class="material-symbols-outlined">block</span>
                        </button>
                        `
                            : ""
                        }
                        ${
                          school.status === "suspended"
                            ? `
                        <button class="btn-icon btn-success" onclick="activateSchool(${school.id})" title="Activate">
                            <span class="material-symbols-outlined">check_circle</span>
                        </button>
                        `
                            : ""
                        }
                    </div>
                </div>
            `,
    )
    .join("");
}

function updatePagination(pagination) {
  currentPage = pagination.currentPage;
  totalPages = pagination.totalPages;
  document.getElementById("pageInfo").textContent =
    `Page ${currentPage} of ${totalPages}`;
  document.getElementById("btnPrev").disabled = currentPage === 1;
  document.getElementById("btnNext").disabled = currentPage === totalPages;
}

function filterSchools() {
  currentFilter = document.getElementById("statusFilter").value;
  currentPage = 1;
  loadSchools(currentPage);
}

function searchSchools() {
  searchQuery = document.getElementById("searchInput").value;
  currentPage = 1;
  loadSchools(currentPage);
}

function previousPage() {
  if (currentPage > 1) {
    loadSchools(currentPage - 1);
  }
}

function nextPage() {
  if (currentPage < totalPages) {
    loadSchools(currentPage + 1);
  }
}

function viewAnalytics(schoolId) {
  window.location.href = `/admin/school-analytics.html?id=${schoolId}`;
}

async function viewSchoolDetails(schoolId) {
  try {
    const response = await fetch(`/api/admin/schools/${schoolId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });

    if (response.ok) {
      const school = await response.json();
      displaySchoolDetailsModal(school);
    }
  } catch (error) {
    console.error("Error loading school details:", error);
  }
}

function displaySchoolDetailsModal({ school }) {
  console.log(school);
  const content = document.getElementById("schoolDetailsContent");
  content.innerHTML = `
                <div class="details-grid">
                    <div class="detail-item">
                        <span class="detail-label">School Name:</span>
                        <span class="detail-value">${school.schoolName}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Email:</span>
                        <span class="detail-value">${school.schoolEmail}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Phone:</span>
                        <span class="detail-value">${
                          school.schoolPhone || "N/A"
                        }</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Address:</span>
                        <span class="detail-value">${
                          school.schoolAddress
                        }</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Administrator:</span>
                        <span class="detail-value">${school.adminName}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Admin Email:</span>
                        <span class="detail-value">${school.adminEmail}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Admin Phone:</span>
                        <span class="detail-value">${
                          school.adminPhone || "N/A"
                        }</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Status:</span>
                        <span class="status-badge status-${school.status}">${
                          school.status
                        }</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Registered:</span>
                        <span class="detail-value">${new Date(
                          school.createdAt,
                        ).toLocaleDateString()}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Total Students:</span>
                        <span class="detail-value">${
                          school.totalStudents
                        }</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Registered Students:</span>
                        <span class="detail-value">${
                          school.registeredStudents
                        }</span>
                    </div>
                </div>
            `;
  document.getElementById("schoolDetailsModal").classList.add("active");
}

function closeModal() {
  document.getElementById("schoolDetailsModal").classList.remove("active");
}

async function approveSchool(schoolId) {
  if (!confirm("Are you sure you want to approve this school?")) {
    return;
  }

  try {
    const response = await fetch(`/api/admin/schools/${schoolId}/approve`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });

    if (response.ok) {
      alert("School approved successfully!");
      loadSchoolsStatistics();
      loadSchools(currentPage);
    } else {
      const data = await response.json();
      alert(data.message || "Failed to approve school");
    }
  } catch (error) {
    console.error("Error approving school:", error);
    alert("An error occurred. Please try again.");
  }
}

async function rejectSchool(schoolId) {
  const reason = prompt("Please enter rejection reason:");
  if (!reason) return;

  try {
    const response = await fetch(`/api/admin/schools/${schoolId}/reject`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({ reason }),
    });

    if (response.ok) {
      alert("School rejected");
      loadSchoolsStatistics();
      loadSchools(currentPage);
    } else {
      const data = await response.json();
      alert(data.message || "Failed to reject school");
    }
  } catch (error) {
    console.error("Error rejecting school:", error);
    alert("An error occurred. Please try again.");
  }
}

async function suspendSchool(schoolId) {
  const reason = prompt("Please enter suspension reason:");
  if (!reason) return;

  try {
    const response = await fetch(`/api/admin/schools/${schoolId}/suspend`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({ reason }),
    });

    if (response.ok) {
      alert("School suspended");
      loadSchoolsStatistics();
      loadSchools(currentPage);
    } else {
      const data = await response.json();
      alert(data.message || "Failed to suspend school");
    }
  } catch (error) {
    console.error("Error suspending school:", error);
    alert("An error occurred. Please try again.");
  }
}

async function activateSchool(schoolId) {
  if (!confirm("Are you sure you want to activate this school?")) {
    return;
  }

  try {
    const response = await fetch(`/api/admin/schools/${schoolId}/activate`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });

    if (response.ok) {
      alert("School activated successfully!");
      loadSchoolsStatistics();
      loadSchools(currentPage);
    } else {
      const data = await response.json();
      alert(data.message || "Failed to activate school");
    }
  } catch (error) {
    console.error("Error activating school:", error);
    alert("An error occurred. Please try again.");
  }
}
