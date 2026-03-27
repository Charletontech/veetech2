// ===================================
// Authentication JavaScript (IMPROVED)
// ===================================

// Initialize on page load
document.addEventListener("DOMContentLoaded", () => {
  ThemeUtils.init();
});

// ===================================
// LOGIN HANDLER
// ===================================
const loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const submitBtn = e.target.querySelector('button[type="submit"]');
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    // Validation
    if (!ValidationUtils.isValidEmail(email)) {
      UIUtils.showToast("Please enter a valid email address", "error");
      return;
    }

    if (!password) {
      UIUtils.showToast("Please enter your password", "error");
      return;
    }

    UIUtils.showLoading(submitBtn);

    try {
      const { response, data } = await APIUtils.post("/api/auth/login", {
        email,
        password,
      });

      if (response.status === 403)
        UIUtils.showToast(
          "info",
          "Pending Approval!",
          data.message || "Please verify your email or await approval.",
        );

      if (response.ok) {
        AuthUtils.setAuth(data.token, data.user);
        UIUtils.showToast("success", "Login successful!", "welcome back");

        // Redirect based on role
        setTimeout(() => {
          AuthUtils.redirectToDashboard();
        }, 2500);
      }

      if (response.status === 400) {
        // wrong credentials
        UIUtils.showToast(
          "info",
          "Invalid credentials!",
          data.message || "Your email or password is incorrect.",
        );
      }
    } catch (error) {
      console.error("Login error:", error);
      UIUtils.showToast(
        "error",
        "Network Error",
        "Network error. Please check your connection.",
      );
    } finally {
      UIUtils.hideLoading(submitBtn);
    }
  });
}

// ===================================
// SIGNUP HANDLER
// ===================================
const signupForm = document.getElementById("signupForm");
if (signupForm) {
  signupForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const submitBtn = e.target.querySelector('button[type="submit"]');
    const fullName = document.getElementById("fullName").value;
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    const grade = document.getElementById("grade").value;

    // Validation
    if (!fullName.trim()) {
      UIUtils.showToast("error", "Please enter your full name");
      return;
    }

    if (!ValidationUtils.isValidEmail(email)) {
      UIUtils.showToast("error", "Please enter a valid email address");
      return;
    }

    if (!ValidationUtils.isStrongPassword(password)) {
      UIUtils.showToast(
        "error",
        "Password Error",
        "Password must be at least 8 characters with uppercase, lowercase, and numbers",
      );
      return;
    }

    if (password !== confirmPassword) {
      UIUtils.showToast("error", "Password Error", "Passwords do not match!");
      return;
    }

    UIUtils.showLoading(submitBtn);

    try {
      const { response, data } = await APIUtils.post("/api/students/register", {
        fullName: ValidationUtils.sanitize(fullName),
        email,
        password,
        grade: grade || null,
      });

      if (response.ok) {
        localStorage.setItem("pendingEmail", email);
        UIUtils.showToast(
          "success",
          "Registration successful! ",
          data.message + " You will be redirected to login.",
        );
        // "Please check your email."

        setTimeout(() => {
          window.location.href = "/login.html";
        }, 6000);

        // setTimeout(() => {
        //   window.location.href = "/email-verification.html";
        // }, 1000);
      } else {
        UIUtils.showToast(
          "error",
          "Registration Failed!",
          data.message || "Registration failed. Please try again.",
        );
      }
    } catch (error) {
      console.error("Registration error:", error);
      UIUtils.showToast("error", "Network error. Please try again.");
    } finally {
      UIUtils.hideLoading(submitBtn);
    }
  });
}

// ===================================
// SCHOOL REGISTRATION HANDLER
// ===================================
const schoolRegisterForm = document.getElementById("schoolRegisterForm");
if (schoolRegisterForm) {
  schoolRegisterForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const submitBtn = e.target.querySelector('button[type="submit"]');
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    // Validation
    if (!ValidationUtils.isStrongPassword(password)) {
      UIUtils.showToast(
        "error",
        "Error",
        "Password must be at least 8 characters with uppercase, lowercase, and numbers",
      );
      return;
    }

    if (password !== confirmPassword) {
      UIUtils.showToast("info", "Error", "Passwords do not match!");
      return;
    }

    const terms = document.getElementById("terms").checked;
    if (!terms) {
      UIUtils.showToast(
        "info",
        "Error",
        "Please agree to the Terms of Service",
      );
      return;
    }

    const formData = {
      schoolName: ValidationUtils.sanitize(
        document.getElementById("schoolName").value,
      ),
      schoolAddress: ValidationUtils.sanitize(
        document.getElementById("schoolAddress").value,
      ),
      schoolEmail: document.getElementById("schoolEmail").value,
      schoolPhone: document.getElementById("schoolPhone").value,
      adminName: ValidationUtils.sanitize(
        document.getElementById("adminName").value,
      ),
      adminEmail: document.getElementById("adminEmail").value,
      adminPhone: document.getElementById("adminPhone").value,
      password: password,
    };

    // Validate emails
    if (
      !ValidationUtils.isValidEmail(formData.schoolEmail) ||
      !ValidationUtils.isValidEmail(formData.adminEmail)
    ) {
      UIUtils.showToast("info", "Error", "Please enter valid email addresses");
      return;
    }

    UIUtils.showLoading(submitBtn);

    try {
      const { response, data } = await APIUtils.post(
        "/api/schools/register",
        formData,
      );

      if (response.ok) {
        localStorage.setItem("pendingEmail", formData.adminEmail);
        UIUtils.showToast(
          "success",
          "Registration successful!",
          "Registration submitted! Awaiting admin approval.",
        );

        // setTimeout(() => {
        //   window.location.href = "/email-verification.html";
        // }, 1500);
      } else {
        UIUtils.showToast(
          "error",
          "Registration Failed!",
          data.message || "Registration failed. Please try again.",
        );
      }
    } catch (error) {
      console.error("Registration error:", error);
      UIUtils.showToast(
        "error",
        "Network error!",
        "Network error. Please try again.",
      );
    } finally {
      UIUtils.hideLoading(submitBtn);
    }
  });
}

// ===================================
// ADMIN LOGIN HANDLER
// ===================================
const adminLoginForm = document.getElementById("adminLoginForm");
if (adminLoginForm) {
  adminLoginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const submitBtn = e.target.querySelector('button[type="submit"]');
    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;

    if (!username || !password) {
      UIUtils.showToast(
        "error",
        "Empty Fields!",
        "Please enter username and password",
      );
      return;
    }

    UIUtils.showLoading(submitBtn);

    try {
      const { response, data } = await APIUtils.post("/api/auth/admin/login", {
        username,
        password,
      });

      if (response.ok) {
        AuthUtils.setAuth(data.token, data.user);
        UIUtils.showToast("success", "Login successful!");

        setTimeout(() => {
          window.location.href = "/admin/admin-dashboard.html";
        }, 500);
      } else {
        UIUtils.showToast("error", data.message || "Invalid credentials");
      }
    } catch (error) {
      console.error("Login error:", error);
      UIUtils.showToast("error", "Network error. Please try again.");
    } finally {
      UIUtils.hideLoading(submitBtn);
    }
  });
}

// ===================================
// FORGOT PASSWORD HANDLER
// ===================================
async function resetPassword() {
  const email = document.getElementById("email").value;

  if (!email) {
    UIUtils.showToast("Please enter your email address", "error");
    return;
  }

  if (!ValidationUtils.isValidEmail(email)) {
    UIUtils.showToast("Please enter a valid email address", "error");
    return;
  }

  try {
    const { response, data } = await APIUtils.post(
      "/api/auth/forgot-password",
      {
        email,
      },
    );

    if (response.ok) {
      UIUtils.showToast(
        "success",
        "Success",
        "Password reset link sent to your email!",
      );
      setTimeout(() => {
        window.location.href = "/login.html";
      }, 2000);
    } else {
      UIUtils.showToast(
        "error",
        "Failed",
        data.message || "Failed to send reset link",
      );
    }
  } catch (error) {
    console.error("Error:", error);
    UIUtils.showToast("error", "Failed", "Network error. Please try again.");
  }
}

// ===================================
// RESEND VERIFICATION
// ===================================
async function resendVerification() {
  const email = localStorage.getItem("pendingEmail");

  if (!email) {
    UIUtils.showToast("No pending verification found", "error");
    return;
  }

  try {
    const { response, data } = await APIUtils.post(
      "/api/auth/resend-verification",
      {
        email,
      },
    );

    if (response.ok) {
      UIUtils.showToast("Verification email sent!", "success");
    } else {
      UIUtils.showToast(data.message || "Failed to resend email", "error");
    }
  } catch (error) {
    console.error("Error:", error);
    UIUtils.showToast("Network error. Please try again.", "error");
  }
}

// ===================================
// SOCIAL LOGIN HANDLERS
// ===================================
function handleSocialLogin(provider) {
  // Redirect to OAuth endpoint
  window.location.href = `/api/auth/${provider}`;
}

// ===================================
// UTILITY FUNCTIONS
// ===================================
function goBack() {
  window.history.back();
}

function logout() {
  if (confirm("Are you sure you want to logout?")) {
    AuthUtils.logout();
  }
}
