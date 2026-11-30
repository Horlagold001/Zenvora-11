document.addEventListener("DOMContentLoaded", async () => {
  const client = window.supabaseClient;
  const status = document.getElementById("businessStatus");
  const card = document.getElementById("businessCard");

  const params = new URLSearchParams(window.location.search);
  const businessId = params.get("id");

  function showError(message) {
    status.textContent = message;
    card.hidden = true;
  }

  if (!client) {
    showError("Supabase is not connected.");
    return;
  }

  if (!businessId) {
    showError("No business was selected.");
    return;
  }

  try {
    const {
      data: { session },
      error: sessionError
    } = await client.auth.getSession();

    if (sessionError) throw sessionError;

    if (!session) {
      showError("Sign in to view this business.");
      return;
    }

    const { data: business, error } = await client
      .from("business_profiles")
      .select("id,business_name,category,description,location")
      .eq("id", businessId)
      .eq("status", "published")
      .maybeSingle();

    if (error) throw error;

    if (!business) {
      showError("Business not found or unavailable.");
      return;
    }

    const name = business.business_name || "Business";

    document.getElementById("businessName").textContent = name;

    document.getElementById("businessCategory").textContent =
      business.category || "Business";

    document.getElementById("businessLocation").textContent =
      business.location || "Location not specified";

    document.getElementById("businessDescription").textContent =
      business.description || "No description provided.";

    document.getElementById("businessAvatar").textContent =
      name.trim().charAt(0).toUpperCase();

    status.hidden = true;
    card.hidden = false;

  } catch (error) {
    console.error("Business profile error:", error);
    showError("Could not load this business profile.");
  }
});