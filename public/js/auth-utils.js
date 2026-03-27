// ===================================
// Authentication Utilities
// Centralized auth functions to avoid code duplication
// ===================================

const AuthUtils = {
  // Store auth data
  setAuth(token, user) {
    console.log("Setting new authentication data for role:", user.role);
    // Clear any existing auth data first to avoid contamination
    this.clearAuth();
    
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
    localStorage.setItem("authTimestamp", Date.now().toString());
  },

  // Get token
  getToken() {
    return localStorage.getItem("token");
  },

  // Get user
  getUser() {
    try {
      return JSON.parse(localStorage.getItem("user") || "{}");
    } catch (e) {
      return {};
    }
  },

  // Update token
  updateToken(token) {
    localStorage.setItem("token", token);
    localStorage.setItem("authTimestamp", Date.now().toString());
  },

  // Check if authenticated
  isAuthenticated() {
    const token = this.getToken();
    const timestamp = localStorage.getItem("authTimestamp");
    const user = this.getUser();

    console.log("Checking authentication:", { 
      hasToken: !!token, 
      hasTimestamp: !!timestamp, 
      userRole: user?.role 
    });

    if (!token || !timestamp) {
      console.warn("Authentication failed: Missing token or timestamp");
      return false;
    }

    // Check if token is older than 7 days (configurable)
    const sevenDays = 7 * 24 * 60 * 60 * 1000;
    if (Date.now() - parseInt(timestamp) > sevenDays) {
      console.warn("Authentication failed: Token expired");
      this.clearAuth();
      return false;
    }

    return true;
  },

  // Check user role
  hasRole(role) {
    const user = this.getUser();
    const hasRole = user.role === role;
    console.log(`Checking role: required=${role}, current=${user.role}, match=${hasRole}`);
    return hasRole;
  },

  // Clear auth data
  clearAuth() {
    console.log("Clearing authentication data");
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("authTimestamp");
    localStorage.removeItem("examSession");
    localStorage.removeItem("examResult");
  },

  // Redirect based on role
  redirectToDashboard() {
    const user = this.getUser();
    const roleRoutes = {
      admin: "/admin/admin-dashboard.html",
      school: "/school/school-dashboard.html",
      student: "/student/student-dashboard.html",
    };

    console.log("Redirecting to dashboard for role:", user.role);
    window.location.href = roleRoutes[user.role] || "/login.html";
  },

  // Check auth and redirect if not authenticated
  requireAuth(requiredRole = null) {
    console.log(`requireAuth called for role: ${requiredRole || 'any'}`);
    
    if (!this.isAuthenticated()) {
      console.error("Not authenticated, redirecting to login");
      // If we require admin, redirect to admin login
      if (requiredRole === "admin") {
        window.location.href = "/admin/admin-login.html";
      } else {
        window.location.href = "/login.html";
      }
      return false;
    }

    if (requiredRole && !this.hasRole(requiredRole)) {
      console.error(`Role mismatch: required ${requiredRole}`);
      alert("Unauthorized access");
      this.redirectToDashboard();
      return false;
    }

    console.log("Authentication verified");
    return true;
  },

  // Logout
  logout() {
    this.clearAuth();
    window.location.href = "/login.html";
  },
};

// Dark mode utilities
const ThemeUtils = {
  init() {
    const savedTheme = localStorage.getItem("theme");
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)",
    ).matches;

    if (savedTheme === "dark" || (!savedTheme && prefersDark)) {
      document.documentElement.classList.add("dark");
    }
  },

  toggle() {
    const isDark = document.documentElement.classList.toggle("dark");
    localStorage.setItem("theme", isDark ? "dark" : "light");
    return isDark;
  },

  setDark(isDark) {
    if (isDark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  },
};

// API utilities
const APIUtils = {
  // Make authenticated API call
  async request(endpoint, options = {}) {
    const token = AuthUtils.getToken();

    const config = {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    };

    // Add auth token if available
    if (token) {
      config.headers["Authorization"] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(endpoint, config);
      const data = await response.json();

      // Handle unauthorized
      if (response.status === 401) {
        AuthUtils.clearAuth();
        
        // If we are on an admin path, redirect to admin login
        if (window.location.pathname.startsWith('/admin')) {
          window.location.href = "/admin/admin-login.html";
        } else {
          window.location.href = "/login.html";
        }
        throw new Error("Unauthorized");
      }

      // Handle forbidden
      // if (response.status === 403) {
      //   throw new Error("Access forbidden");
      // }

      return { response, data };
    } catch (error) {
      console.error("API Error:", error);
      throw error;
    }
  },

  // GET request
  async get(endpoint) {
    return this.request(endpoint, { method: "GET" });
  },

  // POST request
  async post(endpoint, body) {
    return this.request(endpoint, {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  // PUT request
  async put(endpoint, body) {
    return this.request(endpoint, {
      method: "PUT",
      body: JSON.stringify(body),
    });
  },

  // DELETE request
  async delete(endpoint) {
    return this.request(endpoint, { method: "DELETE" });
  },
};

// Form validation utilities
const ValidationUtils = {
  // Validate email
  isValidEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  },

  // Validate password strength
  isStrongPassword(password) {
    // At least 8 chars, 1 uppercase, 1 lowercase, 1 number
    return (
      password.length >= 8 &&
      /[A-Z]/.test(password) &&
      /[a-z]/.test(password) &&
      /[0-9]/.test(password)
    );
  },

  // Sanitize input (basic XSS prevention)
  sanitize(input) {
    const div = document.createElement("div");
    div.textContent = input;
    return div.innerHTML;
  },

  // Validate phone number (basic)
  isValidPhone(phone) {
    const re = /^[\d\s\-\+\(\)]+$/;
    return re.test(phone) && phone.replace(/\D/g, "").length >= 10;
  },
};

// UI utilities
const UIUtils = {
  _loadingInterval: null, // To store the interval ID for loading messages

  getAlertLibrary() {
    return typeof window !== "undefined" ? window.CoolAlert : undefined;
  },

  // Show loading state
  showLoading(element) {
    if (element) {
      element.disabled = true;
      element.classList.add("loading");
    }
  },

  // Hide loading state
  hideLoading(element) {
    if (element) {
      element.disabled = false;
      element.classList.remove("loading");
    }
  },

  showLoadingModal(text, intervalId = null) {
    const modal = document.getElementById("loadingModal");
    const modalText = document.getElementById("loadingModalText");
    if (modal && modalText) {
      modalText.textContent = text;
      modal.classList.add("active");
      if (intervalId) {
        UIUtils._loadingInterval = intervalId;
      }
    }
  },

  setLoadingModalText(text) {
    const modalText = document.getElementById("loadingModalText");
    if (modalText) {
      modalText.textContent = text;
    }
  },

  hideLoadingModal() {
    const modal = document.getElementById("loadingModal");
    if (modal) {
      modal.classList.remove("active");
      // Clear any active loading message interval
      if (UIUtils._loadingInterval) {
        clearInterval(UIUtils._loadingInterval);
        UIUtils._loadingInterval = null;
      }
    }
  },

  // Show toast notification (you can enhance this)
  showToast(icon, title, message) {
    const alertLibrary = UIUtils.getAlertLibrary();

    if (alertLibrary && typeof alertLibrary.show === "function") {
      alertLibrary.show({
        icon: icon,
        title: title,
        text: message,
        showCancelButton: false,
        showConfirmButton: false,
      });
      return;
    }

    const fallbackMessage = [title, message].filter(Boolean).join("\n");
    window.alert(fallbackMessage || "An action was completed.");
  },

  showDialog(
    icon = "warning",
    title,
    message,
    callback = null,
    confirmButtonText = "Confirm",
    cancelCallback = null,
    cancelButtonText = "Cancel"
  ) {
    const alertLibrary = UIUtils.getAlertLibrary();

    if (alertLibrary && typeof alertLibrary.show === "function") {
      alertLibrary
        .show({
          title: title,
          text: message,
          icon: icon,
          showCancelButton: true,
          confirmButtonText,
          cancelButtonText,
        })
        .then((result) => {
          if (result.isConfirmed && callback) {
            callback();
          } else if (result.dismiss === "cancel" && cancelCallback) {
            cancelCallback();
          }
        });
      return;
    }

    const confirmed = window.confirm([title, message].filter(Boolean).join("\n"));
    if (confirmed && callback) {
      callback();
    } else if (!confirmed && cancelCallback) {
      cancelCallback();
    }
  },

  // Show confirmation dialog
  async confirm(message) {
    return window.confirm(message);
  },
};

// Export for use in other files
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    AuthUtils,
    ThemeUtils,
    APIUtils,
    ValidationUtils,
    UIUtils,
  };
}
