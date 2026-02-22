// ===================================
// School Multi-Step Registration
// ===================================

let currentStep = 1;
const totalSteps = 3;

// Navigate to next step
function nextStep() {
  console.log("worf");
  if (validateCurrentStep()) {
    if (currentStep < totalSteps) {
      // Mark current step as completed
      document
        .querySelector(`.progress-step[data-step="${currentStep}"]`)
        .classList.add("completed");

      // Hide current step
      document
        .querySelector(`.form-step[data-step="${currentStep}"]`)
        .classList.remove("active");

      // Move to next step
      currentStep++;

      // Show next step
      document
        .querySelector(`.form-step[data-step="${currentStep}"]`)
        .classList.add("active");
      document
        .querySelector(`.progress-step[data-step="${currentStep}"]`)
        .classList.add("active");

      // Scroll to top
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }
}

// Navigate to previous step
function previousStep() {
  if (currentStep > 1) {
    // Remove active from current
    document
      .querySelector(`.progress-step[data-step="${currentStep}"]`)
      .classList.remove("active");
    document
      .querySelector(`.form-step[data-step="${currentStep}"]`)
      .classList.remove("active");

    // Move to previous step
    currentStep--;

    // Show previous step
    document
      .querySelector(`.form-step[data-step="${currentStep}"]`)
      .classList.add("active");
    document
      .querySelector(`.progress-step[data-step="${currentStep}"]`)
      .classList.remove("completed");

    // Scroll to top
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

// Validate current step
function validateCurrentStep() {
  const currentStepElement = document.querySelector(
    `.form-step[data-step="${currentStep}"]`
  );
  const inputs = currentStepElement.querySelectorAll("input[required]");

  for (let input of inputs) {
    if (!input.value.trim()) {
      input.focus();
      alert(`Please fill in the ${input.placeholder || input.name}`);
      return false;
    }

    // Email validation
    if (input.type === "email" && !isValidEmail(input.value)) {
      input.focus();
      alert("Please enter a valid email address");
      return false;
    }
  }

  // Step 3 specific validations
  if (currentStep === 3) {
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    const terms = document.getElementById("terms").checked;

    if (password.length < 8) {
      alert("Password must be at least 8 characters long");
      return false;
    }

    if (password !== confirmPassword) {
      alert("Passwords do not match");
      return false;
    }

    if (!terms) {
      alert("Please agree to the Terms of Service and Privacy Policy");
      return false;
    }
  }

  return true;
}

// Email validation helper
function isValidEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

// Handle form submission
document
  .getElementById("schoolRegisterForm")
  .addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!validateCurrentStep()) {
      return;
    }

    const formData = {
      schoolName: document.getElementById("schoolName").value,
      schoolAddress: document.getElementById("schoolAddress").value,
      schoolEmail: document.getElementById("schoolEmail").value,
      schoolPhone: document.getElementById("schoolPhone").value,
      adminName: document.getElementById("adminName").value,
      adminEmail: document.getElementById("adminEmail").value,
      adminPhone: document.getElementById("adminPhone").value,
      password: document.getElementById("password").value,
    };

    try {
      const response = await fetch("/api/schools/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem("pendingEmail", formData.adminEmail);
        alert(
          "Registration successful! Your school registration will be reviewed by our admin team."
        );
        // create login session here and redirect to dashboard
        AuthUtils.setAuth(data.token, data.user);
        window.location.href = "/school/school-dashboard.html";

        // alert(
        //   "Registration successful! Please check your email for verification. Your school will be reviewed by our admin team."
        // );
        // window.location.href = "/email-verification.html";
      } else {
        alert(data.message || "Registration failed. Please try again.");
      }
    } catch (error) {
      console.error("Registration error:", error);
      alert("An error occurred. Please try again.");
    }
  });

// Initialize
document.addEventListener("DOMContentLoaded", () => {
  // Set first step as active
  document.querySelector('.form-step[data-step="1"]').classList.add("active");
  document
    .querySelector('.progress-step[data-step="1"]')
    .classList.add("active");
});

// ...existing code...

// Initialize event handlers
document.addEventListener("DOMContentLoaded", () => {
  // Set first step as active
  const firstStep = document.querySelector('.form-step[data-step="1"]');
  if (firstStep) firstStep.classList.add("active");
  const firstProgress = document.querySelector('.progress-step[data-step="1"]');
  if (firstProgress) firstProgress.classList.add("active");

  // Add event listeners for controls (replace inline onclick usage)
  document.querySelectorAll('[data-action="next"]').forEach((button) => {
    button.addEventListener("click", nextStep);
  });

  document.querySelectorAll('[data-action="previous"]').forEach((button) => {
    button.addEventListener("click", previousStep);
  });

  document.querySelectorAll('[data-action="back"]').forEach((button) => {
    button.addEventListener("click", () => window.history.back());
  });
});
