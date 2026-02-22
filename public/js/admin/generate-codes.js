let generatedCodes = [];

document.addEventListener("DOMContentLoaded", () => {
  AuthUtils.requireAuth("admin");
  loadRecentCodes();
});

function goBack() {
  window.location.href = "manage-codes.html";
}

async function generateCodes() {
  const quantity = document.getElementById("codeQuantity").value;
  const examType = document.getElementById("examType").value;
  const generateBtn = document.getElementById("generateBtn");

  if (!quantity || quantity < 1 || quantity > 1000) {
    alert("Please enter a valid quantity (1-1000)");
    return;
  }

  if (!examType) {
    alert("Please select an exam type");
    return;
  }

  UIUtils.showLoading(generateBtn);

  try {
    const { response, data } = await APIUtils.post(
      "/api/admin/codes/generate",
      {
        quantity: parseInt(quantity),
        examType: examType,
      }
    );

    if (response.ok) {
      generatedCodes = data.codes;
      document.getElementById(
        "successMessage"
      ).textContent = `${quantity} access code${
        quantity > 1 ? "s" : ""
      } have been generated successfully!`;
      document.getElementById("successModal").classList.add("active");
      loadRecentCodes();
    } else {
      alert(data.message || "Failed to generate codes");
    }
  } catch (error) {
    console.error("Error generating codes:", error);
    alert("Network error. Please try again.");
  } finally {
    UIUtils.hideLoading(generateBtn);
  }
}

async function loadRecentCodes() {
  try {
    const { response, data } = await APIUtils.get(
      "/api/admin/codes/recent?limit=10"
    );

    if (response.ok && data.codes && data.codes.length > 0) {
      displayRecentCodes(data.codes);
    }
  } catch (error) {
    console.error("Error loading recent codes:", error);
  }
}

function displayRecentCodes(codes) {
  const tbody = document.getElementById("recentCodesBody");

  tbody.innerHTML = codes
    .map(
      (code) => `
                <tr>
                    <td><code class="code-display">${code.code}</code></td>
                    <td><span class="badge">${code.examType.toUpperCase()}</span></td>
                    <td><span class="status-badge status-${code.status}">${
        code.status
      }</span></td>
                    <td>
                        <button class="btn-icon" onclick="copyCode('${
                          code.code
                        }')" title="Copy">
                            <span class="material-symbols-outlined">content_copy</span>
                        </button>
                    </td>
                </tr>
            `
    )
    .join("");
}

function copyCode(code) {
  navigator.clipboard.writeText(code).then(() => {
    alert("Code copied to clipboard!");
  });
}

function downloadCodes() {
  if (generatedCodes.length === 0) {
    alert("No codes to download");
    return;
  }

  const csvContent =
    "Code,Exam Type,Status\n" +
    generatedCodes.map((c) => `${c.code},${c.examType},${c.status}`).join("\n");

  const blob = new Blob([csvContent], { type: "text/csv" });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `access-codes-${Date.now()}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}

function closeModal(modalId) {
  document.getElementById(modalId).classList.remove("active");
  generatedCodes = [];
}
