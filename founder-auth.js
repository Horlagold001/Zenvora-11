
document.addEventListener("DOMContentLoaded", async function () {

  const supabase = window.supabaseClient;

  if (!supabase) {
    console.error("Supabase client is unavailable.");
    return;
  }

  const loginForm = document.getElementById("founderLoginForm");
  const loginMessage = document.getElementById("loginMessage");
  const loginButton = document.getElementById("founderLoginButton");

  // FOUNDER LOGIN PAGE
  if (loginForm) {

    // If an existing session belongs to the founder,
    // send them directly to the dashboard.
    const { data: sessionData } = await supabase.auth.getSession();

    if (sessionData.session) {
      const { data, error } = await supabase.rpc(
        "is_platform_founder"
      );

      if (!error && data === true) {
        window.location.replace("founder-dashboard.html");
        return;
      }
    }

    loginForm.addEventListener("submit", async function (event) {
      event.preventDefault();

      loginButton.disabled = true;
      loginButton.textContent = "Verifying...";
      loginMessage.textContent = "";

      const email = document.getElementById("founderEmail").value.trim();
      const password = document.getElementById("founderPassword").value;

      try {

        const { data: loginData, error: loginError } =
          await supabase.auth.signInWithPassword({
            email: email,
            password: password
          });

        if (loginError) {
          throw loginError;
        }

        const { data: isFounder, error: founderError } =
          await supabase.rpc("is_platform_founder");

        if (founderError) {
          await supabase.auth.signOut();
          throw founderError;
        }

        if (isFounder !== true) {
          await supabase.auth.signOut();
          throw new Error("This account is not authorised for founder access.");
        }

        loginMessage.style.color = "#16834A";
        loginMessage.textContent = "Founder verified. Opening dashboard...";

        window.location.replace("founder-dashboard.html");

      } catch (error) {

        loginMessage.style.color = "#C0392B";
        loginMessage.textContent =
          error.message || "Unable to sign in.";

        loginButton.disabled = false;
        loginButton.textContent = "Sign In Securely";
      }
    });

    return;
  }

  // FOUNDER DASHBOARD PROTECTION
  if (document.body.classList.contains("auth-checking")) {

    try {

      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError || !sessionData.session) {
        window.location.replace("founder-login.html");
        return;
      }

      const { data: isFounder, error: founderError } =
        await supabase.rpc("is_platform_founder");

      if (founderError || isFounder !== true) {
        await supabase.auth.signOut();
        window.location.replace("founder-login.html");
        return;
      }

      // Founder verified: reveal the dashboard.
      document.body.classList.remove("auth-checking");

      // Optional logout button, if added to the dashboard.
      const logoutButton = document.getElementById("founderLogout");

      if (logoutButton) {
        logoutButton.addEventListener("click", async function () {
          logoutButton.disabled = true;

          const { error } = await supabase.auth.signOut();

          if (error) {
            logoutButton.disabled = false;
            alert("Unable to sign out. Please try again.");
            return;
          }

          window.location.replace("founder-login.html");
        });
      }

    } catch (error) {
      console.error("Founder verification failed:", error);
      window.location.replace("founder-login.html");
    }
  }

});
