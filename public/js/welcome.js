// ===================================
// Welcome Page JavaScript
// ===================================

document.addEventListener("DOMContentLoaded", () => {
  initWelcomePage();
});

// Initialize welcome page
function initWelcomePage() {
  // Check if user is already logged in
  const token = localStorage.getItem("token");
  const user = localStorage.getItem("user");

  if (token && user) {
    // Redirect to appropriate dashboard
    const userData = JSON.parse(user);
    redirectToDashboard(userData.role);
  }

  // Initialize dark mode
  initDarkMode();
}

// Dark mode initialization
function initDarkMode() {
  const isDark =
    localStorage.getItem("theme") === "dark" ||
    (!localStorage.getItem("theme") &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);

  if (isDark) {
    document.documentElement.classList.add("dark");
  }
}

// Redirect based on user role
function redirectToDashboard(role) {
  switch (role) {
    case "admin":
      window.location.href = "/admin/admin-dashboard.html";
      break;
    case "school":
      window.location.href = "/school/school-dashboard.html";
      break;
    case "student":
      window.location.href = "/student/student-dashboard.html";
      break;
    default:
      localStorage.removeItem("token");
      localStorage.removeItem("user");
  }
}

// Handle get started button
function handleGetStarted() {
  window.location.href = "/login.html";
}
