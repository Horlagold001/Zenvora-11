document.addEventListener("DOMContentLoaded", async function () {
  const client = window.supabaseClient;

  const loading = document.getElementById("accountLoading");
  const content = document.getElementById("accountContent");
  const status = document.getElementById("accountStatus");

  const form = document.getElementById("profileForm");
  const saveButton = document.getElementById("saveProfile");
  const signOutButton = document.getElementById("accountSignOut");

  const businessForm = document.getElementById("businessForm");
  const businessSave = document.getElementById("saveBusiness");
  const businessMessage = document.getElementById("businessStatusMessage");

  const communityForm = document.getElementById("communityForm");
  const communitySave = document.getElementById("saveCommunity");
  const communityMessage = document.getElementById("communityStatusMessage");

  const pictureInput = document.getElementById("profilePicture");
  const avatarPreview = document.getElementById("avatarPreview");

  let communityId = null;
  let avatarUrl = "";
  let previewUrl = null;

  function showStatus(message) {
    status.textContent = message;
  }

  function showBusiness(message) {
    businessMessage.textContent = message;
  }

  function showCommunity(message) {
    communityMessage.textContent = message;
  }

  function value(id) {
    return document.getElementById(id).value.trim();
  }

  if (!client || !client.auth) {
    loading.hidden = true;
    showStatus("Unable to connect to Zenvora.");
    return;
  }

  try {
    const { data: authData, error: authError } =
      await client.auth.getUser();

    if (authError || !authData.user) {
      window.location.replace("login.html");
      return;
    }

    const user = authData.user;

    const { data: profile, error: profileError } = await client
      .from("profiles")
      .select("display_name, username, bio, discoverable, avatar_url")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profileError) throw profileError;
    if (!profile) throw new Error("Your profile was not found.");

    document.getElementById("accountEmail").textContent =
      user.email || "";

    document.getElementById("displayName").value =
      profile.display_name || "";

    document.getElementById("username").value =
      profile.username || "";

    document.getElementById("bio").value =
      profile.bio || "";

    avatarUrl = profile.avatar_url || "";

    if (avatarUrl) {
      avatarPreview.src = avatarUrl;
      avatarPreview.hidden = false;
    }

    const visibilityLabel = document.createElement("label");
    const visibilityCheckbox = document.createElement("input");

    visibilityCheckbox.type = "checkbox";
    visibilityCheckbox.id = "profileDiscoverable";
    visibilityCheckbox.checked = profile.discoverable === true;
    visibilityCheckbox.style.width = "auto";

    visibilityLabel.append(
      visibilityCheckbox,
      document.createTextNode(" Show my profile in People discovery")
    );

    saveButton.parentNode.insertBefore(
      visibilityLabel,
      saveButton
    );
    
    const overview = document.getElementById("profileOverview");
const editButton = document.getElementById("editAccount");
const cancelButton = document.getElementById("cancelProfile");
const overviewAvatar = document.getElementById("overviewAvatar");

let savedProfile = {
  display_name: profile.display_name || "",
  username: profile.username || "",
  bio: profile.bio || "",
  discoverable: profile.discoverable === true,
  avatar_url: profile.avatar_url || ""
};

function renderOverview() {
  document.getElementById("overviewName").textContent =
    savedProfile.display_name || "Account holder";

  document.getElementById("overviewUsername").textContent =
    "@" + savedProfile.username;

  document.getElementById("overviewBio").textContent =
    savedProfile.bio || "No bio added yet.";

  document.getElementById("overviewVisibility").textContent =
    savedProfile.discoverable ? "Visible" : "Hidden";

  if (savedProfile.avatar_url) {
    overviewAvatar.src = savedProfile.avatar_url;
    overviewAvatar.hidden = false;
  } else {
    overviewAvatar.hidden = true;
  }
}

function restoreProfile() {
  document.getElementById("displayName").value =
    savedProfile.display_name;

  document.getElementById("username").value =
    savedProfile.username;

  document.getElementById("bio").value =
    savedProfile.bio;

  visibilityCheckbox.checked = savedProfile.discoverable;
  pictureInput.value = "";

  if (previewUrl) {
    URL.revokeObjectURL(previewUrl);
    previewUrl = null;
  }

  if (savedProfile.avatar_url) {
    avatarPreview.src = savedProfile.avatar_url;
    avatarPreview.hidden = false;
  } else {
    avatarPreview.removeAttribute("src");
    avatarPreview.hidden = true;
  }
}

editButton.addEventListener("click", function () {
  restoreProfile();
  overview.hidden = true;
  form.hidden = false;
  showStatus("");
});

cancelButton.addEventListener("click", function () {
  restoreProfile();
  form.hidden = true;
  overview.hidden = false;
  showStatus("");
});

renderOverview();

    const allowedTypes = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp"
    };

    pictureInput.addEventListener("change", function () {
      const file = pictureInput.files[0];

      if (!file) return;

      if (!allowedTypes[file.type] || file.size > 2097152) {
        pictureInput.value = "";
        showStatus("Choose a JPG, PNG or WebP image up to 2 MB.");
        return;
      }

      if (previewUrl) URL.revokeObjectURL(previewUrl);

      previewUrl = URL.createObjectURL(file);
      avatarPreview.src = previewUrl;
      avatarPreview.hidden = false;
      showStatus("");
    });

    // Load existing business
    const { data: business, error: businessError } = await client
      .from("business_profiles")
      .select("business_name, category, description, location, status")
      .eq("user_id", user.id)
      .maybeSingle();

    if (businessError) {
      showBusiness("Could not load business: " + businessError.message);
      businessSave.disabled = true;
    } else if (business) {
      document.getElementById("businessName").value =
        business.business_name || "";

      document.getElementById("businessCategory").value =
        business.category || "";

      document.getElementById("businessDescription").value =
        business.description || "";

      document.getElementById("businessLocation").value =
        business.location || "";

      document.getElementById("businessStatus").value =
        business.status || "draft";
    }

    // Load existing community
    const { data: community, error: communityError } = await client
      .from("communities")
      .select("id, name, category, description, location, status")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (communityError) {
      showCommunity("Could not load community: " + communityError.message);
      communitySave.disabled = true;
    } else if (community) {
      communityId = community.id;

      document.getElementById("communityName").value =
        community.name || "";

      document.getElementById("communityCategory").value =
        community.category || "";

      document.getElementById("communityDescription").value =
        community.description || "";

      document.getElementById("communityLocation").value =
        community.location || "";

      document.getElementById("communityStatus").value =
        community.status || "draft";
    }
    // Business and community overview controls

let savedBusiness = business || null;
let savedCommunity = community || null;

function setupOverview(prefix, initialData, fields) {
  const overview = document.getElementById(prefix + "Overview");
  const form = document.getElementById(prefix + "Form");
  const create = document.getElementById("create" + fields.label);
  const edit = document.getElementById("edit" + fields.label);
  const cancel = document.getElementById("cancel" + fields.label);

  let saved = initialData;

  function render() {
    const exists = Boolean(saved);

    overview.hidden = !exists;
    create.hidden = exists;
    form.hidden = true;

    if (!exists) return;

    Object.keys(fields.map).forEach(function (key) {
      const suffix = fields.map[key];
      const element = document.getElementById(
        prefix + "Overview" + suffix
      );

      if (element) {
        element.textContent = saved[key] || "Not provided";
      }
    });

    document.getElementById(
      prefix + "OverviewVisibility"
    ).textContent =
      saved.status === "published" ? "Published" : "Draft";
  }

  function fillForm() {
    Object.keys(fields.map).forEach(function (key) {
      const suffix = fields.map[key];
      const input = document.getElementById(prefix + suffix);

      if (input) {
        input.value = saved ? (saved[key] || "") : "";
      }
    });

    document.getElementById(prefix + "Status").value =
      saved ? (saved.status || "draft") : "draft";
  }

  function openForm() {
    fillForm();
    overview.hidden = true;
    create.hidden = true;
    form.hidden = false;
  }

  create.addEventListener("click", openForm);
  edit.addEventListener("click", openForm);

  cancel.addEventListener("click", function () {
    render();
  });

  render();

  return {
    update: function (data) {
      saved = data;
      render();
    }
  };
}

const businessCard = setupOverview(
  "business",
  savedBusiness,
  {
    label: "Business",
    map: {
      business_name: "Name",
      category: "Category",
      location: "Location",
      description: "Description"
    }
  }
);

const communityCard = setupOverview(
  "community",
  savedCommunity,
  {
    label: "Community",
    map: {
      name: "Name",
      category: "Category",
      location: "Location",
      description: "Description"
    }
  }
);

// Do not allow creation when loading failed.
if (businessError) {
  document.getElementById("createBusiness").hidden = true;
}

if (communityError) {
  document.getElementById("createCommunity").hidden = true;
}

    loading.hidden = true;
    content.hidden = false;

    // Save profile and picture
    form.addEventListener("submit", async function (event) {
      event.preventDefault();

      const displayName = value("displayName");
      const username = value("username").toLowerCase();
      const file = pictureInput.files[0];

      if (!displayName) {
        showStatus("Please enter your display name.");
        return;
      }

      if (!/^[a-z0-9_]{3,20}$/.test(username)) {
        showStatus("Enter a valid username.");
        return;
      }

      if (file && (!allowedTypes[file.type] || file.size > 2097152)) {
        showStatus("Choose a JPG, PNG or WebP image up to 2 MB.");
        return;
      }

      saveButton.disabled = true;
      showStatus("Saving your profile...");

      let uploadedPath = null;

      try {
        let nextAvatarUrl = avatarUrl;

        if (file) {
          const extension = allowedTypes[file.type];

          uploadedPath =
            user.id + "/" + Date.now() + "." + extension;

          const { error: uploadError } = await client.storage
            .from("avatars")
            .upload(uploadedPath, file, {
              contentType: file.type,
              upsert: false
            });

          if (uploadError) throw uploadError;

          const { data: urlData } = client.storage
            .from("avatars")
            .getPublicUrl(uploadedPath);

          nextAvatarUrl = urlData.publicUrl;
        }

        const { error } = await client
          .from("profiles")
          .update({
            display_name: displayName,
            username: username,
            bio: value("bio"),
            discoverable: visibilityCheckbox.checked,
            avatar_url: nextAvatarUrl || null,
            updated_at: new Date().toISOString()
          })
          .eq("user_id", user.id)
          .select("user_id")
          .single();

        if (error) throw error;
        businessCard.update(saved);

        avatarUrl = nextAvatarUrl;

        if (previewUrl) {
          URL.revokeObjectURL(previewUrl);
          previewUrl = null;
        }

        pictureInput.value = "";

        if (avatarUrl) {
          avatarPreview.src = avatarUrl;
          avatarPreview.hidden = false;
        }

        document.getElementById("username").value = username;
        savedProfile = {
  display_name: displayName,
  username: username,
  bio: value("bio"),
  discoverable: visibilityCheckbox.checked,
  avatar_url: avatarUrl || ""
};

renderOverview();
form.hidden = true;
overview.hidden = false;

showStatus("Profile saved successfully.");
      } catch (error) {
        if (uploadedPath) {
          await client.storage.from("avatars").remove([uploadedPath]);
        }

        showStatus(
          error.code === "23505"
            ? "That username is already taken."
            : "Could not save profile: " + error.message
        );
      } finally {
        saveButton.disabled = false;
      }
    });

    // Save business
    businessForm.addEventListener("submit", async function (event) {
      event.preventDefault();

      const businessName = value("businessName");

      if (!businessName) {
        showBusiness("Please enter your business name.");
        return;
      }

      businessSave.disabled = true;
      showBusiness("Saving business profile...");

      try {
        const { data: saved, error } = await client
          .from("business_profiles")
          .upsert({
            user_id: user.id,
            business_name: businessName,
            category: value("businessCategory"),
            description: value("businessDescription"),
            location: value("businessLocation"),
            status: document.getElementById("businessStatus").value,
            updated_at: new Date().toISOString()
          }, {
            onConflict: "user_id"
          })
          .select("business_name, category, description, location, status")
          .single();

        if (error) throw error;

        showBusiness(
          saved.status === "published"
            ? "Business profile published successfully."
            : "Business draft saved successfully."
        );
      } catch (error) {
        showBusiness("Could not save business: " + error.message);
      } finally {
        businessSave.disabled = false;
      }
    });

    // Save community
    communityForm.addEventListener("submit", async function (event) {
      event.preventDefault();

      const communityName = value("communityName");

      if (!communityName) {
        showCommunity("Please enter your community name.");
        return;
      }

      communitySave.disabled = true;
      showCommunity("Saving community...");

      const communityData = {
        owner_id: user.id,
        name: communityName,
        category: value("communityCategory"),
        description: value("communityDescription"),
        location: value("communityLocation"),
        status: document.getElementById("communityStatus").value,
        updated_at: new Date().toISOString()
      };

      try {
        let result;

        if (communityId) {
          result = await client
            .from("communities")
            .update(communityData)
            .eq("id", communityId)
            .eq("owner_id", user.id)
            .select("id, name, category, description, location, status")
            .single();
        } else {
          result = await client
            .from("communities")
            .insert(communityData)
            .select("id, status")
            .single();
        }

        if (result.error) throw result.error;

        communityId = result.data.id;
        communityCard.update(result.data);

        showCommunity(
          result.data.status === "published"
            ? "Community published successfully."
            : "Community draft saved successfully."
        );
      } catch (error) {
        showCommunity("Could not save community: " + error.message);
      } finally {
        communitySave.disabled = false;
      }
    });

    // Sign out
    signOutButton.addEventListener("click", async function () {
      signOutButton.disabled = true;

      try {
        const { error } = await client.auth.signOut();

        if (error) throw error;

        window.location.replace("login.html");
      } catch (error) {
        showStatus("Sign out failed: " + error.message);
        signOutButton.disabled = false;
      }
    });

  } catch (error) {
    loading.hidden = true;
    showStatus("Account error: " + error.message);
  }
});