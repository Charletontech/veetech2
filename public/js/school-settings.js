// ===================================
// School Settings JavaScript
// ===================================

document.addEventListener("DOMContentLoaded", () => {
  checkSchoolAuth();
  loadSchoolProfile();
});

// Check school authentication
function checkSchoolAuth() {
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  if (!token || user.role !== "school") {
    window.location.href = "/login.html";
    return false;
  }
  return true;
}

// Load school profile
async function loadSchoolProfile() {
  try {
    const response = await fetch("/api/schools/profile", {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });

    if (response.ok) {
      const data = await response.json();
      const school = data.school;
      document.getElementById("schoolName").textContent = school.schoolName;
      document.getElementById("schoolEmail").textContent = school.email;
    } else {
      console.error("Failed to load school profile");
    }
  } catch (error) {
    console.error("Error loading school profile:", error);
  }
}

// Modal handling
function openModal(modalId) {
  document.getElementById(modalId).classList.add("active");
}

function closeModal(modalId) {
  document.getElementById(modalId).classList.remove("active");
}

// Handle password change
document
  .getElementById("changePasswordForm")
  .addEventListener("submit", async (e) => {
    e.preventDefault();

    const currentPassword = document.getElementById("currentPassword").value;
    const newPassword = document.getElementById("newPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    const submitBtn = document.getElementById("submitBtn");

    if (newPassword !== confirmPassword) {
      UIUtils.showToast("error", "Oops!", "New passwords do not match!");

      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Updating...";

    try {
      const response = await fetch("/api/schools/change-password", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      const data = await response.json();

      if (response.ok) {
        UIUtils.showToast(
          "success",
          "Success!",
          "Password changed successfully!"
        );

        closeModal("changePasswordModal");
        document.getElementById("changePasswordForm").reset();
      } else {
        UIUtils.showToast(
          "error",
          "Oops...",
          data.message || "Failed to change password"
        );
      }
    } catch (error) {
      console.error("Error changing password:", error);
      UIUtils.showToast(
        "error",
        "Oops...",
        "An error occurred. Please try again."
      );
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Update";
    }
  });

// Logout
function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.location.href = "/login.html";
}
