document.addEventListener("DOMContentLoaded", async function () {
  const section = document.getElementById("post-opportunity");
  const form = document.getElementById("opportunityForm");
  const message = document.getElementById("opportunityMessage");
  const client = window.supabaseClient;

  if (!section || !form || !message || !client) return;

  const { data, error } = await client.auth.getUser();
  if (error || !data.user) return;

  const user = data.user;
  section.hidden = false;

  form.addEventListener("submit", async function (event) {
    event.preventDefault();

    const status = event.submitter?.value;
    if (!["draft", "published"].includes(status)) return;

    const title = document.getElementById("opportunityTitle").value.trim();
    const description = document.getElementById("opportunityDescription").value.trim();
    const category = document.getElementById("opportunityCategory").value;
    const location = document.getElementById("opportunityLocation").value.trim();
    const image = document.getElementById("opportunityImage").files[0];

    if (title.length < 3 || description.length < 10) {
      message.textContent = "Enter a valid title and description.";
      return;
    }

    const extensions = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp"
    };

    if (
      image &&
      (!extensions[image.type] || image.size > 5 * 1024 * 1024)
    ) {
      message.textContent = "Use a JPG, PNG or WebP image under 5 MB.";
      return;
    }

    const buttons = form.querySelectorAll('button[type="submit"]');
    buttons.forEach(button => button.disabled = true);

    let imagePath = null;
    let uploaded = false;
    message.textContent = "Saving opportunity...";

    try {
      if (image) {
        imagePath =
          user.id + "/" + crypto.randomUUID() + "." + extensions[image.type];

        const { error: uploadError } = await client.storage
          .from("opportunity-images")
          .upload(imagePath, image);

        if (uploadError) throw uploadError;
        uploaded = true;
      }

      const { error: insertError } = await client
        .from("opportunities")
        .insert({
          user_id: user.id,
          title,
          description,
          category,
          location: location || null,
          status,
          image_path: imagePath
        });

      if (insertError) throw insertError;

      form.reset();

      message.textContent = status === "published"
        ? "Opportunity published successfully."
        : "Draft saved successfully.";

    } catch (error) {
      if (uploaded && imagePath) {
        try {
          const { error: cleanupError } = await client.storage
            .from("opportunity-images")
            .remove([imagePath]);

          if (cleanupError) {
            console.error("Image cleanup failed:", cleanupError);
          }
        } catch (cleanupError) {
          console.error("Image cleanup failed:", cleanupError);
        }
      }

      const errorMessage = error?.message || "Please try again.";

      if (errorMessage.includes("Free plan limit reached")) {
        message.textContent =
          "You've reached your Free plan limit of 3 published opportunities this month.";

        const upgradeLink = document.createElement("a");
        upgradeLink.href = "pricing.html";
        upgradeLink.className = "upgrade-plan-btn";
        upgradeLink.textContent = "View Paid plans";

        message.appendChild(upgradeLink);
      } else {
        message.textContent = "Could not save: " + errorMessage;
      }

    } finally {
      buttons.forEach(button => button.disabled = false);
    }
  });
});


document.addEventListener("DOMContentLoaded", async function () {
  const client = window.supabaseClient;
  const postsStat = document.getElementById("publishedPostsStat");
  const postsStatus = document.getElementById("publishedPostsStatus");

  if (!postsStat || !postsStatus || !client) return;

  try {
    const { count, error } = await client
      .from("opportunities")
      .select("id", { count: "exact", head: true })
      .eq("status", "published");

    if (error) throw error;

    postsStat.textContent = count ?? 0;
    postsStatus.textContent = "Published opportunities";

  } catch (error) {
    console.error("Published posts error:", error);
    postsStatus.textContent = "Unable to load";
  }
});