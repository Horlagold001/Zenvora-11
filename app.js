document.addEventListener("DOMContentLoaded", function () {

  // =========================================
  // MOBILE NAVIGATION
  // =========================================

  const menuToggle = document.getElementById("menuToggle");
  const navLinks = document.getElementById("navLinks");

  if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", function () {
      const isOpen = navLinks.classList.toggle("active");

      menuToggle.setAttribute("aria-expanded", String(isOpen));
      menuToggle.textContent = isOpen ? "✕" : "☰";
    });
  }

  // =========================================
  // AUTOMATIC COPYRIGHT YEAR
  // =========================================

  const year = document.getElementById("year");

  if (year) {
    year.textContent = new Date().getFullYear();
  }

  // =========================================
  // PUBLIC EXPLORE CATEGORY SWITCHING
  // =========================================

  const categoryButtons = document.querySelectorAll(
    "#exploreCategories [data-category]"
  );

  const categoryContent = {
    people: {
      title: "Explore people",
      description: "Discover individuals on Zenvora.",
      emptyTitle: "No public profiles yet",
      emptyDescription: "Public profiles will appear here when people join Zenvora."
    },

    businesses: {
      title: "Explore businesses",
      description: "Discover businesses and what they offer.",
      emptyTitle: "No public businesses yet",
      emptyDescription: "Public business profiles will appear here when businesses join Zenvora."
    },

    communities: {
      title: "Explore communities",
      description: "Find communities and shared interests.",
      emptyTitle: "No public communities yet",
      emptyDescription: "Public community previews will appear here when communities are created."
    },

    opportunities: {
      title: "Explore opportunities",
      description: "Discover services, customers, resources, partnerships and jobs.",
      emptyTitle: "No published opportunities yet",
      emptyDescription: "Opportunities will appear here when users publish them."
    }
  };

  categoryButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      const content = categoryContent[button.dataset.category];

      if (!content) return;

      categoryButtons.forEach(function (item) {
        item.classList.remove("selected");
        item.setAttribute("aria-pressed", "false");
      });

      button.classList.add("selected");
      button.setAttribute("aria-pressed", "true");

      const fields = {
        exploreTitle: content.title,
        exploreDescription: content.description,
        emptyTitle: content.emptyTitle,
        emptyDescription: content.emptyDescription
      };

      Object.keys(fields).forEach(function (id) {
        const element = document.getElementById(id);

        if (element) {
          element.textContent = fields[id];
        }
      });
    });
  });

  // =========================================
  // ZENVORA LOGIN WITH SUPABASE AUTH
  // =========================================

  const loginForm = document.getElementById("loginForm");

  if (loginForm) {
    const loginEmail = document.getElementById("loginEmail");
    const loginPassword = document.getElementById("loginPassword");
    const loginStatus = document.getElementById("loginStatus");
    const loginButton = loginForm.querySelector('button[type="submit"]');

    loginForm.addEventListener("submit", async function (event) {
      event.preventDefault();

      if (loginStatus) {
        loginStatus.textContent = "";
      }

      const client = window.supabaseClient;

      if (!client || !client.auth) {
        if (loginStatus) {
          loginStatus.textContent =
            "Supabase is not connected. Check the script paths.";
        }

        return;
      }

      if (!loginEmail || !loginPassword || !loginButton) return;

      loginButton.disabled = true;
      loginButton.textContent = "Signing in...";

      try {
        const { data, error } = await client.auth.signInWithPassword({
          email: loginEmail.value.trim(),
          password: loginPassword.value
        });

        if (error) throw error;

        if (!data.session) {
          throw new Error("No login session was created.");
        }

        if (loginStatus) {
          loginStatus.textContent = "Signed in successfully.";
        }

        window.location.href = "index.html";

      } catch (error) {
        if (loginStatus) {
          loginStatus.textContent =
            "Sign-in failed: " + (error.message || "Please try again.");
        }

        loginButton.disabled = false;
        loginButton.textContent = "Sign in";
      }
    });
  }

  // =========================================
  // PASSWORD VISIBILITY CONTROLS
  // =========================================

  document.querySelectorAll(".password-toggle").forEach(function (button) {
    button.addEventListener("click", function () {
      const target = document.getElementById(button.dataset.toggle);

      if (!target) return;

      const showing = target.type === "text";

      target.type = showing ? "password" : "text";
      button.textContent = showing ? "Show" : "Hide";
    });
  });

  // =========================================
  // ZENVORA REGISTRATION
  // =========================================

  const registerForm = document.getElementById("registerForm");

  if (registerForm) {
    const fullName = document.getElementById("fullName");
    const username = document.getElementById("username");
    const email = document.getElementById("registerEmail");
    const password = document.getElementById("registerPassword");
    const confirmPassword = document.getElementById("confirmPassword");
    const agreeTerms = document.getElementById("agreeTerms");
    const strengthBar = document.getElementById("strengthBar");
    const strengthText = document.getElementById("strengthText");

    function showError(id, message) {
      const element = document.getElementById(id);

      if (element) {
        element.textContent = message;
      }
    }

    function clearErrors() {
      registerForm.querySelectorAll(".field-error").forEach(function (item) {
        item.textContent = "";
      });

      registerForm.querySelectorAll("input").forEach(function (item) {
        item.classList.remove("invalid");
      });
    }

    function setError(input, errorId, message) {
      if (input) {
        input.classList.add("invalid");
      }

      showError(errorId, message);
    }

    function resetStrength() {
      if (strengthBar) {
        strengthBar.style.width = "0%";
      }

      if (strengthText) {
        strengthText.textContent = "At least 8 characters";
      }
    }

    const requiredFields = [
      fullName,
      username,
      email,
      password,
      confirmPassword,
      agreeTerms
    ];

    if (requiredFields.some(function (field) {
      return !field;
    })) {

      console.error("Registration form is missing a required field.");

      registerForm.addEventListener("submit", function (event) {
        event.preventDefault();
        alert("Registration form configuration is incomplete.");
      });

    } else {

      [
        [fullName, "fullNameError"],
        [username, "usernameError"],
        [email, "emailError"],
        [password, "passwordError"],
        [confirmPassword, "confirmPasswordError"]
      ].forEach(function (pair) {

        pair[0].addEventListener("input", function () {
          pair[0].classList.remove("invalid");
          showError(pair[1], "");
        });

      });

      agreeTerms.addEventListener("change", function () {
        showError("termsError", "");
      });

      // Password strength checker

      password.addEventListener("input", function () {
        const value = password.value;
        let score = 0;

        if (value.length >= 8) score++;
        if (/[A-Z]/.test(value)) score++;
        if (/[a-z]/.test(value)) score++;
        if (/[0-9]/.test(value)) score++;
        if (/[^A-Za-z0-9]/.test(value)) score++;

        if (!value) score = 0;

        const levels = [
          ["0%", "At least 8 characters", "#D94B4B"],
          ["20%", "Very weak", "#D94B4B"],
          ["40%", "Weak", "#E39A36"],
          ["60%", "Fair", "#D5B83E"],
          ["80%", "Good", "#20A879"],
          ["100%", "Strong", "#20A879"]
        ];

        if (strengthBar) {
          strengthBar.style.width = levels[score][0];
          strengthBar.style.background = levels[score][2];
        }

        if (strengthText) {
          strengthText.textContent = levels[score][1];
        }
      });

      // Registration submission

      registerForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        clearErrors();

        let valid = true;

        const usernameValue = username.value.trim().toLowerCase();

        if (fullName.value.trim().length < 2) {
          setError(
            fullName,
            "fullNameError",
            "Enter your full name."
          );

          valid = false;
        }

        if (!/^[a-z0-9_]{3,20}$/.test(usernameValue)) {
          setError(
            username,
            "usernameError",
            "Use 3–20 letters, numbers or underscores."
          );

          valid = false;
        }

        if (!email.validity.valid || !email.value.trim()) {
          setError(
            email,
            "emailError",
            "Enter a valid email address."
          );

          valid = false;
        }

        if (password.value.length < 8) {
          setError(
            password,
            "passwordError",
            "Password must contain at least 8 characters."
          );

          valid = false;
        }

        if (
          !confirmPassword.value ||
          confirmPassword.value !== password.value
        ) {
          setError(
            confirmPassword,
            "confirmPasswordError",
            "Passwords do not match."
          );

          valid = false;
        }

        if (!agreeTerms.checked) {
          showError(
            "termsError",
            "You must agree before continuing."
          );

          valid = false;
        }

        if (!valid) return;

        const client = window.supabaseClient;

        if (!client || !client.auth) {
          alert("Supabase is not connected. Check the script paths.");
          return;
        }

        const submitButton = registerForm.querySelector(
          'button[type="submit"], input[type="submit"]'
        );

        if (submitButton) {
          submitButton.disabled = true;
        }

        try {
          const { data, error } = await client.auth.signUp({
            email: email.value.trim(),
            password: password.value,

            options: {
              data: {
                full_name: fullName.value.trim(),
                username: usernameValue
              }
            }
          });

          if (error) throw error;

          if (data.session) {
            alert("Account created successfully!");
          } else {
            alert(
              "Registration submitted. Check your email for a confirmation link."
            );
          }

          registerForm.reset();
          resetStrength();

          registerForm.querySelectorAll(".password-toggle").forEach(
            function (button) {
              const target = document.getElementById(button.dataset.toggle);

              if (target) {
                target.type = "password";
              }

              button.textContent = "Show";
            }
          );

        } catch (error) {
          console.error("Registration error:", error);

          alert(
            "Registration failed: " +
            (error.message || "Please try again.")
          );

        } finally {
          if (submitButton) {
            submitButton.disabled = false;
          }
        }
      });
    }
  }

  // =========================================
  // PASSWORD RECOVERY PLACEHOLDER
  // =========================================

  const forgotLink = document.getElementById("forgotLink");

  if (forgotLink) {
    forgotLink.addEventListener("click", function (event) {
      event.preventDefault();

      alert("Password recovery is not connected yet.");
    });
  }

  // =========================================
  // HOMEPAGE SESSION AND NAVIGATION CONTROLS
  // =========================================

  const memberControls = document.querySelectorAll(".member-only");
  const guestControls = document.querySelectorAll(".guest-only");

  // Hide all member controls immediately.
  // They will only appear after Supabase confirms a session.

  memberControls.forEach(function (item) {
    item.hidden = true;
  });

  const client = window.supabaseClient;

  if (client && client.auth) {

    async function updateHomepageSession() {

      try {
        const { data, error } = await client.auth.getSession();

        if (error) {
          throw error;
        }

        const user = data.session ? data.session.user : null;

        // Guest navigation

        guestControls.forEach(function (item) {
          item.hidden = Boolean(user);
        });

        // Member navigation

        memberControls.forEach(function (item) {
          item.hidden = !user;
        });

        // Founder links remain hidden until founder verification

        const founderLinks = [
          document.getElementById("founderDashboardLink"),
          document.getElementById("mobileFounderDashboardLink")
        ].filter(Boolean);

        founderLinks.forEach(function (link) {
          link.hidden = true;
        });

        // Logged-out users stop here

        if (!user) return;

        // Display member name

        const name =
          user.user_metadata?.full_name ||
          "Zenvora member";

        document.querySelectorAll(".member-name").forEach(function (item) {
          item.textContent = name;
        });

        // Update homepage actions when available

        const heroAction = document.getElementById("heroAction");
        const bannerAction = document.getElementById("bannerAction");

        if (heroAction) {
          heroAction.textContent = "Explore opportunities";
          heroAction.href = "explore.html";
        }

        if (bannerAction) {
          bannerAction.textContent = "Explore Zenvora";
          bannerAction.href = "explore.html";
        }

        // Verify founder status through Supabase

        try {
          const { data: isFounder, error: founderError } =
            await client.rpc("is_platform_founder");

          if (founderError) {
            console.error(
              "Founder verification failed:",
              founderError.message
            );

            return;
          }

          if (isFounder === true) {
            founderLinks.forEach(function (link) {
              link.hidden = false;
            });
          }

        } catch (error) {
          console.error("Founder verification error:", error);
        }

      } catch (error) {
        console.error(
          "Homepage session check failed:",
          error.message
        );

        // Fail safely: hide member controls if session cannot be verified

        memberControls.forEach(function (item) {
          item.hidden = true;
        });

        guestControls.forEach(function (item) {
          item.hidden = false;
        });
      }
    }

    // Check current login session

    updateHomepageSession();

    // Listen for login and logout changes

    client.auth.onAuthStateChange(function () {
      setTimeout(function () {
        updateHomepageSession();
      }, 0);
    });

    // Sign out

    const signOutButton = document.getElementById("signOutButton");

    if (signOutButton) {
      signOutButton.addEventListener("click", async function () {

        signOutButton.disabled = true;

        const { error } = await client.auth.signOut();

        if (error) {
          console.error("Sign out failed:", error.message);
          signOutButton.disabled = false;
          alert("Unable to sign out. Please try again.");
          return;
        }

        window.location.href = "index.html";
      });
    }

  } else {

    // Supabase unavailable: never display member controls

    memberControls.forEach(function (item) {
      item.hidden = true;
    });

    guestControls.forEach(function (item) {
      item.hidden = false;
    });
  }

});
