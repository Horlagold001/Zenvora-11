
document.addEventListener("DOMContentLoaded", async () => {
  const results = document.getElementById("opportunityResults");
  const title = document.getElementById("exploreTitle");
  const description = document.getElementById("exploreDescription");
  const buttons = document.querySelectorAll(".category-card");
  const client = window.supabaseClient;

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  const toggle = document.getElementById("menuToggle");
  const nav = document.getElementById("navLinks");

  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
  }

  function element(tag, text, className) {
    const node = document.createElement(tag);
    node.textContent = text || "";
    if (className) node.className = className;
    return node;
  }

  function message(text) {
    results.replaceChildren(
      element("p", text, "explore-message")
    );
  }

  if (!results || !title || !description) return;

  if (!client) {
    message("Supabase is not connected.");
    return;
  }

  let session;

  try {
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    session = data.session;
  } catch (error) {
    message("Could not check your session: " + error.message);
    return;
  }

  if (!session) {
    message("Sign in to explore Zenvora.");
    return;
  }

  const currentUserId = session.user.id;

  let activeCategory = "opportunities";
let loadVersion = 0;
let communityMembersChannel = null;

function watchCommunityMembers() {
  if (communityMembersChannel) return;

  communityMembersChannel = client
    .channel("explore-community-members")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "community_members"
      },
      () => {
        if (activeCategory === "communities") {
          loadCommunities();
        }
      }
    )
    .subscribe();
}

  // OPPORTUNITY CHAT
  async function startChat(item, button, feedback) {
    button.disabled = true;
    button.textContent = "Opening conversation...";
    feedback.textContent = "";

    try {
      const { data, error } = await client.rpc(
        "start_opportunity_chat",
        { p_opportunity_id: item.id }
      );

      if (error) throw error;
      if (!data) throw new Error("No conversation was returned.");

      window.location.href =
        "chat.html?id=" + encodeURIComponent(data);

    } catch (error) {
      feedback.textContent =
        "Could not open conversation: " + error.message;

      button.disabled = false;
      button.textContent = "Contact poster";
    }
  }

  // LOAD OPPORTUNITIES
  async function loadOpportunities() {
    const version = ++loadVersion;
    message("Loading opportunities...");

    try {
      const { data, error } = await client
        .from("opportunities")
        .select("id,user_id,title,description,category,location,image_path,created_at")
        .eq("status", "published")
        .order("created_at", { ascending: false });

      if (version !== loadVersion ||
          activeCategory !== "opportunities") return;

      if (error) throw error;

      if (!data || data.length === 0) {
        message("No published opportunities yet.");
        return;
      }

      results.replaceChildren();

      for (const item of data) {
        if (version !== loadVersion ||
            activeCategory !== "opportunities") return;

        const card = document.createElement("article");
        card.className = "opportunity-card";

        if (item.image_path) {
          try {
            const { data: signed } = await client.storage
              .from("opportunity-images")
              .createSignedUrl(item.image_path, 3600);

            if (version !== loadVersion ||
                activeCategory !== "opportunities") return;

            if (signed?.signedUrl) {
              const img = document.createElement("img");
              img.src = signed.signedUrl;
              img.alt = item.title;
              img.loading = "lazy";
              img.className = "opportunity-image";
              card.appendChild(img);
            }
          } catch (imageError) {
            console.warn(
              "Opportunity image unavailable:",
              imageError
            );
          }
        }

        const body = document.createElement("div");
        body.className = "opportunity-card-body";

        body.append(
          element("span", item.category, "opportunity-category"),
          element("h3", item.title),
          element("p", item.description),
          element("small", item.location || "Location not specified")
        );

        const feedback = element("p", "", "explore-message");
        feedback.setAttribute("role", "status");

        if (item.user_id !== currentUserId) {
          const button = element(
            "button",
            "Contact poster",
            "btn btn-primary"
          );

          button.type = "button";

          button.addEventListener("click", () => {
            startChat(item, button, feedback);
          });

          body.appendChild(button);
        } else {
          body.appendChild(element("small", "Your opportunity"));
        }

        body.appendChild(feedback);
        card.appendChild(body);
        results.appendChild(card);
      }

    } catch (error) {
      if (version === loadVersion) {
        message("Could not load opportunities: " + error.message);
      }
    }
  }

  // LOAD PEOPLE
async function loadPeople() {
  const version = ++loadVersion;
  message("Loading people...");

  try {
    const { data, error } = await client.rpc("discover_people");

    if (version !== loadVersion ||
        activeCategory !== "people") return;

    if (error) throw error;

    const people = data || [];
    results.replaceChildren();

    // Search controls
    const searchBox = document.createElement("div");
    searchBox.className = "people-search";

    const searchLabel = element("label", "Search people");
    searchLabel.htmlFor = "peopleSearch";

    const searchInput = document.createElement("input");
    searchInput.id = "peopleSearch";
    searchInput.type = "search";
    searchInput.placeholder = "Search by name or username";
    searchInput.autocomplete = "off";

    const countText = element("p", "", "people-count");
    const cardList = document.createElement("div");
    cardList.className = "people-list";

    searchBox.append(searchLabel, searchInput, countText);
    results.append(searchBox, cardList);

    function renderPeople() {
      const query = searchInput.value
        .trim()
        .toLowerCase()
        .replace(/^@/, "");

      const filtered = people.filter(person => {
        const name = (person.display_name || "").toLowerCase();
        const username = (person.username || "").toLowerCase();

        return name.includes(query) || username.includes(query);
      });

      countText.textContent =
        filtered.length +
        (filtered.length === 1 ? " member" : " members");

      cardList.replaceChildren();

      if (filtered.length === 0) {
        cardList.appendChild(
          element(
            "p",
            query
              ? "No members match your search."
              : "No members have enabled People discovery yet.",
            "explore-message"
          )
        );
        return;
      }

      filtered.forEach(person => {
        const card = document.createElement("article");
        card.className = "person-card";

        const avatar = document.createElement("div");
        avatar.className = "person-avatar";
        avatar.setAttribute("aria-hidden", "true");

        const initials = (person.display_name || person.username || "Z")
          .trim()
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map(word => word.charAt(0).toUpperCase())
          .join("");

        avatar.textContent = initials || "Z";

        const info = document.createElement("div");
        info.className = "person-info";

        info.append(
          element("span", "Zenvora member", "person-label"),
          element("h3", person.display_name || "Zenvora member"),
          element(
            "p",
            person.username ? "@" + person.username : "",
            "person-username"
          ),
          element("p", person.bio || "No bio added yet.", "person-bio")
        );

        if (person.username) {
  const profileLink = document.createElement("a");
  profileLink.className = "btn btn-primary";
  profileLink.textContent = "View profile";
  profileLink.href =
    "member.html?username=" +
    encodeURIComponent(person.username);

  info.appendChild(profileLink);
}

card.append(avatar, info);
        cardList.appendChild(card);
      });
    }

    searchInput.addEventListener("input", renderPeople);
    renderPeople();

  } catch (error) {
    if (version === loadVersion) {
      message("Could not load people: " + error.message);
    }
  }
}

 // LOAD BUSINESSES
async function loadBusinesses() {
  const version = ++loadVersion;
  message("Loading businesses...");

  try {
    const { data, error } = await client
      .from("business_profiles")
      .select("id,business_name,category,description,location")
      .eq("status", "published")
      .order("created_at", { ascending: false });

    if (version !== loadVersion ||
        activeCategory !== "businesses") return;

    if (error) throw error;

    if (!data || data.length === 0) {
      message("No published businesses yet.");
      return;
    }

    results.replaceChildren();

    data.forEach(business => {
      const card = document.createElement("article");
      card.className = "opportunity-card";

      const body = document.createElement("div");
      body.className = "opportunity-card-body";

      body.append(
        element(
          "span",
          business.category || "Business",
          "opportunity-category"
        ),
        element("h3", business.business_name),
        element(
          "p",
          business.description || "No description provided."
        ),
        element(
          "small",
          business.location || "Location not specified"
        )
      );

      const profileLink = document.createElement("a");
      profileLink.className = "btn btn-primary";
      profileLink.textContent = "View business profile";
      profileLink.href =
        "business.html?id=" + encodeURIComponent(business.id);

      body.appendChild(profileLink);
      card.appendChild(body);
      results.appendChild(card);
    });

  } catch (error) {
    if (version === loadVersion) {
      message("Could not load businesses: " + error.message);
    }
  }
}

  // LOAD COMMUNITIES WITH MEMBER COUNTS
  async function loadCommunities() {
  watchCommunityMembers();
    const version = ++loadVersion;
    message("Loading communities...");

    try {
      const { data, error } = await client
        .from("communities")
        .select("id,owner_id,name,category,description,location")
        .eq("status", "published")
        .order("created_at", { ascending: false });

      if (error) throw error;

      if (version !== loadVersion ||
          activeCategory !== "communities") return;

      if (!data || data.length === 0) {
        message("No published communities yet.");
        return;
      }

      // Get current user's memberships
      const { data: memberships, error: memberError } = await client
        .from("community_members")
        .select("community_id,role")
        .eq("user_id", currentUserId);

      if (memberError) throw memberError;

      if (version !== loadVersion) return;

      // Get public community member counts
      const { data: counts, error: countError } =
        await client.rpc("get_community_member_counts");

      if (countError) throw countError;

      if (version !== loadVersion) return;

      const memberMap = new Map(
        (memberships || []).map(member => [
          member.community_id,
          member.role
        ])
      );

      const countMap = new Map(
        (counts || []).map(item => [
          item.community_id,
          Number(item.member_count)
        ])
      );

      results.replaceChildren();

      data.forEach(community => {
        const card = document.createElement("article");
        card.className = "opportunity-card";

        const body = document.createElement("div");
        body.className = "opportunity-card-body";

        const count = countMap.get(community.id) || 0;

        body.append(
          element(
            "span",
            community.category || "Community",
            "opportunity-category"
          ),
          element("h3", community.name),
          element(
            "p",
            community.description || "No description provided."
          ),
          element(
            "small",
            community.location || "Location not specified"
          ),
          element(
  "span",
  "👥 " + count + (count === 1 ? " member" : " members"),
  "community-member-count"
)
        );

        const feedback = element("p", "", "explore-message");
        feedback.setAttribute("role", "status");

        const button = document.createElement("button");
        button.type = "button";
        button.className = "btn btn-primary";

        const role = memberMap.get(community.id);

        if (role) {
          button.textContent = role === "owner"
            ? "Owner · Open group chat"
            : "Open group chat";

          button.addEventListener("click", () => {
            window.location.href =
              "community-chat.html?id=" +
              encodeURIComponent(community.id);
          });

        } else {
          button.textContent = "Join community";

          button.addEventListener("click", async () => {
            button.disabled = true;
            button.textContent = "Joining...";
            feedback.textContent = "";

            try {
              const { error: joinError } = await client
                .from("community_members")
                .insert({
                  community_id: community.id,
                  user_id: currentUserId,
                  role: "member"
                });

              if (joinError && joinError.code !== "23505") {
                throw joinError;
              }

              feedback.textContent = "You joined this community.";

              await loadCommunities();

            } catch (err) {
              feedback.textContent =
                "Could not join: " + err.message;

              button.disabled = false;
              button.textContent = "Join community";
            }
          });
        }

        body.append(button, feedback);
        card.appendChild(body);
        results.appendChild(card);
      });

    } catch (error) {
      if (version === loadVersion) {
        message("Could not load communities: " + error.message);
      }
    }
  }

  // EXPLORE CATEGORIES
  const categories = {
    opportunities: {
      title: "Explore opportunities",
      description: "Discover published opportunities on Zenvora.",
      load: loadOpportunities
    },

    people: {
      title: "Explore people",
      description: "Discover members who have chosen to appear on Zenvora.",
      load: loadPeople
    },

    businesses: {
      title: "Explore businesses",
      description: "Discover published businesses on Zenvora.",
      load: loadBusinesses
    },

    communities: {
      title: "Explore communities",
      description: "Discover published communities on Zenvora.",
      load: loadCommunities
    }
  };

  buttons.forEach(button => {
    button.addEventListener("click", () => {
      const category = button.dataset.category;
      const selected = categories[category];

      if (!selected) return;

      activeCategory = category;

      buttons.forEach(b => b.classList.remove("selected"));
      button.classList.add("selected");

      title.textContent = selected.title;
      description.textContent = selected.description;

      selected.load();
    });
  });

  loadOpportunities();
});


async function updateExploreSignup() {
  const client = window.supabaseClient;
  const section = document.querySelector(".explore-signup-cta");

  if (!client || !section) return;

  const { data, error } = await client.auth.getSession();

  if (error) {
    console.error("Session check failed:", error.message);
    return;
  }

  // Show the sign-up card only to visitors.
  section.hidden = Boolean(data?.session);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", updateExploreSignup);
} else {
  updateExploreSignup();
}
