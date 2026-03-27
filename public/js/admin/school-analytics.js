let currentSchoolId = null;
let currentPeriod = '1day';

document.addEventListener("DOMContentLoaded", () => {
  const urlParams = new URLSearchParams(window.location.search);
  currentSchoolId = urlParams.get("id");

  if (!currentSchoolId) {
    alert("No school ID provided");
    window.location.href = "/admin/manage-schools.html";
    return;
  }

  loadAnalytics();
});

function goBack() {
  window.location.href = "/admin/manage-schools.html";
}

async function loadAnalytics() {
  try {
    const response = await fetch(`/api/admin/schools/${currentSchoolId}/analytics?period=${currentPeriod}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });

    if (response.ok) {
      const { data } = await response.json();
      document.getElementById("schoolName").textContent = data.schoolName;
      document.getElementById("examCount").textContent = data.examCount;
      
      // Update display label
      const labels = {
        '1day': 'TODAY',
        '1week': 'LAST 7 DAYS',
        '1month': 'LAST 30 DAYS',
        '6months': 'LAST 6 MONTHS'
      };
      document.getElementById("periodDisplay").textContent = labels[currentPeriod];
    } else {
      console.error("Failed to load analytics");
    }
  } catch (error) {
    console.error("Error loading analytics:", error);
  }
}

function updatePeriod(period, btn) {
  currentPeriod = period;
  
  // Update UI buttons
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  
  // Reload data
  loadAnalytics();
}
