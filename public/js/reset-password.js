document.addEventListener("DOMContentLoaded", () => {
  const resetPasswordForm = document.getElementById("resetPasswordForm");

  resetPasswordForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (password !== confirmPassword) {
      UIUtils.showToast("error", "Oops...", "Passwords do not match!");
      return;
    }

    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get("token");

    if (!token) {
      UIUtils.showToast("error", "Oops...", "Invalid or missing reset token.");
      return;
    }

    try {
      const { response, data } = await APIUtils.post(`/api/auth/reset-password/${token}`, { password });

      if (response.ok) {
        UIUtils.showToast("success", "Success!", "Your password has been reset successfully. You can now log in with your new password.");
        setTimeout(() => {
          window.location.href = "/login.html";
        }, 2000);
      } else {
        UIUtils.showToast("error", "Oops...", data.message || "An error occurred. Please try again.");
      }
    } catch (error) {
      console.error("Error resetting password:", error);
      UIUtils.showToast("error", "Oops...", "An error occurred. Please check your internet connection and try again.");
    }
  });
});
