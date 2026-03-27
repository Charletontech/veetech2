document.addEventListener("DOMContentLoaded", async () => {
  ThemeUtils.init();
  await loadLeaderboard();
});

async function loadLeaderboard() {
  const loadingState = document.getElementById("loadingState");
  const emptyState = document.getElementById("emptyState");
  const leaderboardList = document.getElementById("leaderboardList");
  const updatedTime = document.getElementById("updatedTime");
  const participantCount = document.getElementById("participantCount");
  const leaderboardCount = document.getElementById("leaderboardCount");

  try {
    const { response, data } = await APIUtils.get("/api/exams/leaderboard");

    if (!response.ok) {
      throw new Error(data.message || "Failed to load leaderboard");
    }

    const entries = data.data || [];
    const meta = data.meta || {};

    updatedTime.textContent = formatGeneratedTime(meta.generatedAt);
    participantCount.textContent = `${
      meta.totalQualifiedStudents || entries.length
    } elite performers`;
    leaderboardCount.textContent = `${entries.length}/10 filled`;

    if (!entries.length) {
      loadingState.hidden = true;
      emptyState.hidden = false;
      return;
    }

    leaderboardList.innerHTML = entries
      .map((entry) => {
        const subjects = getSubjectSummary(entry);
        const medalClass = getMedalClass(entry.position);

        return `
          <article class="leaderboard-card ${medalClass}">
            <div class="leaderboard-rank">
              <div class="rank-badge">
                ${entry.position === 1 ? '<span class="rank-crown material-symbols-outlined">crown</span>' : ""}
                <span>#${entry.position}</span>
              </div>
              <span class="rank-label">${getRankLabel(entry.position)}</span>
            </div>

            <div class="leaderboard-main">
              <div class="student-identity">
                <div class="student-avatar">${getInitials(entry.fullName)}</div>
                <div>
                  <h3>${sanitize(entry.fullName)}</h3>
                  <p>${sanitize(entry.email)}</p>
                </div>
              </div>

              <div class="leaderboard-metrics">
                <div class="metric-pill">
                  <span class="metric-label">Score</span>
                  <strong>${entry.score}/${entry.totalQuestions}</strong>
                </div>
                <div class="metric-pill">
                  <span class="metric-label">Accuracy</span>
                  <strong>${entry.percentage}%</strong>
                </div>
                <div class="metric-pill">
                  <span class="metric-label">Time</span>
                  <strong>${formatDuration(entry.timeTaken)}</strong>
                </div>
              </div>
            </div>

            <div class="leaderboard-side">
              <div class="detail-group">
                <span class="detail-label">Exam</span>
                <span class="detail-value detail-chip">${entry.examType.toUpperCase()}</span>
              </div>
              <div class="detail-group">
                <span class="detail-label">Subjects</span>
                <span class="detail-value">${sanitize(subjects)}</span>
              </div>
              <div class="detail-group">
                <span class="detail-label">School</span>
                <span class="detail-value">${sanitize(entry.schoolName)}</span>
              </div>
              <div class="detail-group">
                <span class="detail-label">Completed</span>
                <span class="detail-value">${formatDate(entry.completedAt)}</span>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    loadingState.hidden = true;
  } catch (error) {
    console.error("Leaderboard error:", error);
    loadingState.hidden = true;
    emptyState.hidden = false;
    emptyState.querySelector("p").textContent =
      "The leaderboard could not be loaded right now.";
  }
}

function getSubjectSummary(entry) {
  if (Array.isArray(entry.subjects) && entry.subjects.length) {
    return entry.subjects.join(", ");
  }

  return entry.subject || "Mixed exam session";
}

function getInitials(fullName) {
  return (fullName || "Student")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function getRankLabel(position) {
  if (position === 1) return "Crown Leader";
  if (position === 2) return "Velocity Rank";
  if (position === 3) return "Merit Peak";
  return "Top Performer";
}

function getMedalClass(position) {
  if (position === 1) return "is-gold";
  if (position === 2) return "is-silver";
  if (position === 3) return "is-bronze";
  return "";
}

function formatDuration(seconds) {
  const totalSeconds = Number(seconds) || 0;
  const minutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = totalSeconds % 60;

  return `${minutes}m ${remainingSeconds}s`;
}

function formatDate(value) {
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatGeneratedTime(value) {
  if (!value) return "Updated just now";

  return `Updated ${new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })}`;
}

function sanitize(value) {
  return ValidationUtils.sanitize(String(value || ""));
}
