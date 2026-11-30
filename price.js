document.addEventListener("DOMContentLoaded", function () {
  const year = document.getElementById("pricingYear");
  const notice = document.getElementById("pricingNotice");

  if (year) {
    year.textContent = new Date().getFullYear();
  }

  const paidButton = document.querySelector('[data-plan="Paid"]');

  if (!paidButton) return;

  paidButton.addEventListener("click", async function (event) {
    event.preventDefault();

    if (notice) {
      notice.textContent = "Checking your account...";
    }

    try {
      const client = window.supabaseClient;

      if (!client) {
        throw new Error("Supabase client not loaded.");
      }

      const { data, error } = await client.auth.getSession();

      if (error) throw error;

      if (data.session) {
        notice.textContent =
          "Signed in successfully. Paid checkout is not yet available.";
      } else {
        notice.textContent =
          "No active session detected on this Pricing page.";
      }

    } catch (error) {
      console.error("Pricing session error:", error.message);

      if (notice) {
        notice.textContent =
          "Session check failed: " + error.message;
      }
    }
  });
});