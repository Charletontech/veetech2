document.addEventListener("DOMContentLoaded", () => {
  AuthUtils.requireAuth("admin");

  // Initialize dark mode toggle
  const isDark = localStorage.getItem("theme") === "dark";
  document.getElementById("darkMode").checked = isDark;
});

function goBack() {
  window.history.back();
}

function toggleDarkMode() {
  ThemeUtils.toggle();
}

function changePassword(e) {
  e.preventDefault();
  document.getElementById("changePasswordModal").classList.add("active");
}

function closeModal(modalId) {
  document.getElementById(modalId).classList.remove("active");
}

function logout() {
  if (confirm("Are you sure you want to logout?")) {
    AuthUtils.logout();
  }
}

// Handle password change
document
  .getElementById("changePasswordForm")
  .addEventListener("submit", async (e) => {
    e.preventDefault();

    const currentPassword = document.getElementById("currentPassword").value;
    const newPassword = document.getElementById("newPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (newPassword !== confirmPassword) {
      alert("New passwords do not match!");
      return;
    }

    if (!ValidationUtils.isStrongPassword(newPassword)) {
      alert(
        "Password must be at least 8 characters with uppercase, lowercase, and numbers"
      );
      return;
    }

    try {
      const { response, data } = await APIUtils.put(
        "/api/admin/change-password",
        {
          currentPassword,
          newPassword,
        }
      );

      if (response.ok) {
        alert("Password changed successfully!");
        closeModal("changePasswordModal");
        document.getElementById("changePasswordForm").reset();
      } else {
        alert(data.message || "Failed to change password");
      }
    } catch (error) {
      console.error("Error:", error);
      alert("An error occurred. Please try again.");
    }
  });
