
document.addEventListener("DOMContentLoaded", function () {

  const sidebar = document.getElementById("sidebar");
  const menuToggle = document.getElementById("menuToggle");
  const pageTitle = document.getElementById("pageTitle");

  const navigationButtons = document.querySelectorAll(
    ".side-link[data-section]"
  );

  const sections = document.querySelectorAll(
    ".dashboard-section"
  );

  function openSection(sectionName) {

    const target = document.getElementById(
      "section-" + sectionName
    );

    if (!target) return;

    sections.forEach(function (section) {
      section.classList.remove("active");
    });

    target.classList.add("active");

    navigationButtons.forEach(function (button) {
      button.classList.remove("active");
    });

    const activeButton = document.querySelector(
      '.side-link[data-section="' + sectionName + '"]'
    );

    if (activeButton) {
      activeButton.classList.add("active");
      pageTitle.textContent =
        activeButton.textContent.trim();
    }

    if (sidebar) {
      sidebar.classList.remove("open");
    }

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  navigationButtons.forEach(function (button) {

    button.addEventListener("click", function () {
      openSection(button.dataset.section);
    });

  });

  const shortcutButtons = document.querySelectorAll(
    "[data-open-section]"
  );

  shortcutButtons.forEach(function (button) {

    button.addEventListener("click", function () {
      openSection(button.dataset.openSection);
    });

  });

  if (menuToggle && sidebar) {

    menuToggle.addEventListener("click", function () {
      sidebar.classList.toggle("open");
    });

  }

  // Close sidebar when clicking outside it on mobile
  document.addEventListener("click", function (event) {

    if (!sidebar || !sidebar.classList.contains("open")) {
      return;
    }

    if (
      !sidebar.contains(event.target) &&
      !menuToggle.contains(event.target)
    ) {
      sidebar.classList.remove("open");
    }

  });

});

document.addEventListener("DOMContentLoaded", function () {
  const client = window.supabaseClient;
  const records = document.getElementById("userRecords");
  const count = document.getElementById("userCount");
  const search = document.getElementById("userSearch");

  if (!records || !count || !search) return;

  let users = [];

  function renderUsers() {
    const term = search.value.trim().toLowerCase();

    const filtered = users.filter(function (user) {
      return (
        (user.email || "").toLowerCase().includes(term) ||
        (user.account_status || "").toLowerCase().includes(term)
      );
    });

    count.textContent = filtered.length + " account(s)";

    records.replaceChildren();

    if (!filtered.length) {
      records.textContent = "No matching accounts.";
      return;
    }

    const table = document.createElement("table");
    const header = table.createTHead().insertRow();

    ["Email", "Status", "Registered"].forEach(function (label) {
      const cell = document.createElement("th");
      cell.textContent = label;
      header.appendChild(cell);
    });

    const body = table.createTBody();

    filtered.forEach(function (user) {
      const row = body.insertRow();

      [
        user.email || "No email",
        user.account_status,
        user.registered_at
          ? new Date(user.registered_at).toLocaleDateString()
          : "Unknown"
      ].forEach(function (value) {
        row.insertCell().textContent = value;
      });
    });

    records.appendChild(table);
  }

  search.addEventListener("input", renderUsers);

  async function loadUsers() {
    if (!client) {
      records.textContent = "Supabase client unavailable.";
      return;
    }

    const { data, error } =
      await client.rpc("founder_list_users");

    if (error) {
      count.textContent = "Unable to load accounts";
      records.textContent = error.message;
      return;
    }

    users = data || [];
    renderUsers();
  }

  loadUsers();
});


document.addEventListener("DOMContentLoaded", async function () {
  const client = window.supabaseClient;
  const records = document.getElementById("profileRecords");
  const count = document.getElementById("profileCount");

  if (!records || !count) return;

  if (!client) {
    count.textContent = "Unable to load profiles";
    records.textContent = "Supabase client unavailable.";
    return;
  }

  try {
    const { data, error } = await client.rpc("founder_list_profiles");

    if (error) throw error;

    const profiles = data || [];
    count.textContent = profiles.length + " profile(s)";
    records.replaceChildren();

    if (!profiles.length) {
      records.textContent = "No profiles found.";
      return;
    }

    const table = document.createElement("table");
    const header = table.createTHead().insertRow();

    ["Email", "Display name", "Bio", "Created"].forEach(function (label) {
      const cell = document.createElement("th");
      cell.textContent = label;
      header.appendChild(cell);
    });

    const body = table.createTBody();

    profiles.forEach(function (profile) {
      const row = body.insertRow();

      [
        profile.email || "No email",
        profile.display_name || "Not set",
        profile.bio || "Not set",
        profile.created_at
          ? new Date(profile.created_at).toLocaleDateString()
          : "Unknown"
      ].forEach(function (value) {
        row.insertCell().textContent = value;
      });
    });
        records.appendChild(table);
  } catch (error) {
    count.textContent = "Unable to load profiles";
    records.textContent = error.message;
  }
});


document.addEventListener("DOMContentLoaded", async function () {

  const client = window.supabaseClient;

  const usersStat = document.getElementById("totalUsersStat");
  const profilesStat = document.getElementById("totalProfilesStat");

  const usersStatus = document.getElementById("totalUsersStatus");
  const profilesStatus = document.getElementById("totalProfilesStatus");

  if (!client) {
    usersStatus.textContent = "Connection unavailable";
    profilesStatus.textContent = "Connection unavailable";
    return;
  }

  try {
    const [usersResult, profilesResult] = await Promise.all([
      client.rpc("founder_list_users"),
      client.rpc("founder_list_profiles")
    ]);

    if (usersResult.error) throw usersResult.error;
    if (profilesResult.error) throw profilesResult.error;

    usersStat.textContent = (usersResult.data || []).length;
    profilesStat.textContent = (profilesResult.data || []).length;

    usersStatus.textContent = "Registered accounts";
    profilesStatus.textContent = "Registered profiles";

  } catch (error) {
    console.error("Overview statistics error:", error);

    usersStatus.textContent = "Unable to load";
    profilesStatus.textContent = "Unable to load";
  }

});

document.addEventListener("DOMContentLoaded", async function () {

  const client = window.supabaseClient;
  const postsStat = document.getElementById("publishedPostsStat");
  const postsStatus = document.getElementById("publishedPostsStatus");

  if (!client || !postsStat || !postsStatus) return;

  postsStatus.textContent = "Connecting...";

  try {
    const { count, error } = await client
      .from("opportunities")
      .select("id", { count: "exact", head: true })
      .eq("status", "published");

    if (error) throw error;

    postsStat.textContent = count ?? 0;
    postsStatus.textContent = "Published opportunities";

  } catch (error) {
    console.error(
  "Published posts error:",
  error.message,
  error.code,
  error.details,
  error.hint
);
    postsStatus.textContent = error.message || "Connection failed";
  }

});

document.addEventListener("DOMContentLoaded", async function () {
  const client = window.supabaseClient;
  const stat = document.getElementById("activeSubscriptionsStat");
  const status = document.getElementById("activeSubscriptionsStatus");

  if (!client || !stat || !status) return;

  status.textContent = "Connecting...";

  try {
    const now = new Date().toISOString();

    const { count, error } = await client
      .from("subscriptions")
      .select("user_id", { count: "exact", head: true })
      .eq("status", "active")
      .lte("starts_at", now)
      .gt("ends_at", now);

    if (error) throw error;

    stat.textContent = count ?? 0;
    status.textContent = "Active Paid subscriptions";
  } catch (error) {
    console.error("Subscription count:", error);
    status.textContent = "Connection failed";
  }
});