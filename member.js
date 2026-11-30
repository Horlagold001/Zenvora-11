document.addEventListener("DOMContentLoaded", async () => {
  const status = document.getElementById("profileStatus");
  const card = document.getElementById("memberCard");
  const client = window.supabaseClient;

  function showError(message) {
    status.textContent = message;
    card.hidden = true;
  }

  if (!client) {
    showError("Unable to connect to Zenvora.");
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const username = params.get("username");

  if (!username) {
    showError("No member was selected.");
    return;
  }

  try {
    const {
      data: { session },
      error: sessionError
    } = await client.auth.getSession();

    if (sessionError) throw sessionError;

    if (!session) {
      showError("Please sign in to view member profiles.");
      return;
    }

    const { data, error } = await client.rpc("discover_people");

    if (error) throw error;

    const member = (data || []).find(
      person => person.username === username
    );

    if (!member) {
      showError("Member not found or profile unavailable.");
      return;
    }

    const name = member.display_name || member.username;

    document.getElementById("memberName").textContent = name;
    document.getElementById("memberUsername").textContent =
      "@" + member.username;

    document.getElementById("memberBio").textContent =
      member.bio || "This member has not added a bio yet.";

    document.getElementById("memberAvatar").textContent =
      name.trim().split(/\s+/)
        .slice(0, 2)
        .map(word => word.charAt(0).toUpperCase())
        .join("");

    status.hidden = true;
    card.hidden = false;

  } catch (error) {
    console.error("Member profile error:", error);
    showError("Could not load this profile. Please try again.");
  }
});