document.addEventListener("DOMContentLoaded", () => {
  if (!AuthUtils.requireAuth("admin")) return;

  const searchInput = document.getElementById("searchInput");
  const statusFilter = document.getElementById("statusFilter");
  const prevPageBtn = document.getElementById("prevPageBtn");
  const nextPageBtn = document.getElementById("nextPageBtn");
  const pageInfo = document.getElementById("pageInfo");
  const tableBody = document.getElementById("subscriptionsTableBody");

  let currentPage = 1;
  let totalPages = 1;

  async function fetchSubscriptions() {
    const searchTerm = searchInput.value;
    const status = statusFilter.value;
    const url = `/api/admin/subscriptions?page=${currentPage}&search=${searchTerm}&status=${status}`;

    try {
      const { response, data } = await APIUtils.get(url);

      if (response.ok) {
        renderTable(data.subscriptions);
        currentPage = data.pagination.currentPage;
        totalPages = data.pagination.totalPages;
        updatePagination();
      } else {
        UIUtils.showToast("error", "Error", data.message || "Failed to fetch subscriptions");
      }
    } catch (error) {
      console.error("Error fetching subscriptions:", error);
      UIUtils.showToast("error", "Network Error", "Network error. Please try again.");
    }
  }

  function renderTable(subscriptions) {
    if (!subscriptions || subscriptions.length === 0) {
      tableBody.innerHTML = '<tr><td colspan="6" class="text-center">No subscriptions found.</td></tr>';
      return;
    }

    tableBody.innerHTML = subscriptions
      .map(
        (sub) => `
      <tr>
        <td>
          <div>${sub.subscriberName}</div>
          <div class="text-muted">${sub.subscriberEmail}</div>
        </td>
        <td>${sub.plan}</td>
        <td><span class="status ${sub.status}">${sub.status}</span></td>
        <td>${new Date(sub.startDate).toLocaleDateString()}</td>
        <td>${new Date(sub.expiryDate).toLocaleDateString()}</td>
        <td>${sub.amount}</td>
      </tr>
    `
      )
      .join("");
  }

  function updatePagination() {
    pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;
    prevPageBtn.disabled = currentPage === 1;
    nextPageBtn.disabled = currentPage === totalPages;
  }

  function handleFilterChange() {
    currentPage = 1;
    fetchSubscriptions();
  }

  searchInput.addEventListener("input", handleFilterChange);
  statusFilter.addEventListener("change", handleFilterChange);

  prevPageBtn.addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage--;
      fetchSubscriptions();
    }
  });

  nextPageBtn.addEventListener("click", () => {
    if (currentPage < totalPages) {
      currentPage++;
      fetchSubscriptions();
    }
  });

  fetchSubscriptions();
});
