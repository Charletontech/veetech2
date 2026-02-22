// Admin-specific login handler
const adminForm = document.getElementById("adminLoginForm");
if (adminForm) {
  adminForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;

    try {
      const response = await fetch(`/api/auth/admin/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        window.location.href = "/admin/admin-dashboard.html";
      } else {
        alert(data.message || "Login failed. Please try again.");
      }
    } catch (error) {
      console.error("Login error:", error);
      alert("An error occurred. Please try again.");
    }
  });
}

// const adminForm = document.getElementById("adminLoginForm");
// if (adminForm) {
//   adminForm.addEventListener("submit", async (e) => {
//     e.preventDefault();

//     const submitBtn = e.target.querySelector('button[type="submit"]');
//     const username = document.getElementById("username").value;
//     const password = document.getElementById("password").value;

//     UIUtils.showLoading(submitBtn);

//     try {
//       const { response, data } = await APIUtils.post("/api/auth/admin/login", {
//         username,
//         password,
//       });

//       if (response.ok) {
//         AuthUtils.setAuth(data.token, data.user);
//         UIUtils.showToast("Login successful!", "success");
//         window.location.href = "/admin/admin-dashboard.html";
//       } else {
//         UIUtils.showToast(data.message || "Login failed", "error");
//       }
//     } catch (error) {
//       console.error("Login error:", error);
//       UIUtils.showToast("An error occurred. Please try again.", "error");
//     } finally {
//       UIUtils.hideLoading(submitBtn);
//     }
//   });
// }
