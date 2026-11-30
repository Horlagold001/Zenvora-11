
document.addEventListener("DOMContentLoaded", async () => {
  const client = window.supabaseClient;
  const list = document.getElementById("myOpportunityList");
  const status = document.getElementById("manageStatus");

  function message(text) {
    status.textContent = text;
  }

  if (!client) {
    message("Supabase is not connected.");
    return;
  }

  const { data: { user }, error } =
    await client.auth.getUser();

  if (error || !user) {
    message("Please sign in to manage your opportunities.");
    return;
  }

  async function load() {
    message("Loading opportunities...");
    list.replaceChildren();

    const { data, error } = await client
      .from("opportunities")
      .select("id,title,description,category,location,status,image_path")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      message("Could not load: " + error.message);
      return;
    }

    message(data.length
      ? "Your opportunities"
      : "You have not posted any opportunities yet.");

    for (const item of data) {
      const card = document.createElement("article");
      card.className = "opportunity-card";

      const body = document.createElement("div");
      body.className = "opportunity-card-body";

      const heading = document.createElement("h3");
      heading.textContent = item.title;

      const details = document.createElement("p");
      details.textContent = item.description;

      const meta = document.createElement("small");
      meta.textContent =
        item.category + " · " + item.status;

      body.append(meta, heading, details);

      if (item.location) {
        const location = document.createElement("p");
        location.textContent = item.location;
        body.appendChild(location);
      }

      async function update(values) {
        const { data, error } = await client
          .from("opportunities")
          .update({
            ...values,
            updated_at: new Date().toISOString()
          })
          .eq("id", item.id)
          .eq("user_id", user.id)
          .select("id")
          .single();

        if (error || !data) {
          message("Update failed: " +
            (error?.message || "No matching record."));
          return;
        }

        await load();
      }

      function addButton(label, action) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "btn btn-outline";
        button.textContent = label;

        button.addEventListener("click", async () => {
          button.disabled = true;
          try {
            await action();
          } catch (err) {
            message("Action failed: " + err.message);
          } finally {
            button.disabled = false;
          }
        });

        body.appendChild(button);
      }

      addButton("Edit", async () => {
        const title = prompt("Opportunity title:", item.title);
        if (title === null) return;

        const description = prompt(
          "Description:", item.description
        );
        if (description === null) return;

        const location = prompt(
          "Location:", item.location || ""
        );
        if (location === null) return;

        const category = prompt(
          "Category: Services, Customers, Resources, Partnerships or Jobs",
          item.category
        );
        if (category === null) return;

        const categories = [
          "Services", "Customers", "Resources",
          "Partnerships", "Jobs"
        ];

        if (title.trim().length < 3 ||
            title.trim().length > 120 ||
            description.trim().length < 10 ||
            description.trim().length > 3000 ||
            location.trim().length > 120 ||
            !categories.includes(category)) {
          message("Check the title, description, location and category.");
          return;
        }

        await update({
          title: title.trim(),
          description: description.trim(),
          location: location.trim(),
          category
        });
      });

      if (item.status === "draft") {
        addButton("Publish", () =>
          update({ status: "published" })
        );
      }

      if (item.status === "published") {
        addButton("Close", () =>
          update({ status: "closed" })
        );
      }

      addButton("Delete", async () => {
        if (!confirm("Permanently delete this opportunity?")) {
          return;
        }

        const { data, error } = await client
          .from("opportunities")
          .delete()
          .eq("id", item.id)
          .eq("user_id", user.id)
          .select("id")
          .single();

        if (error || !data) {
          message("Delete failed: " +
            (error?.message || "No matching record."));
          return;
        }

        // Remove the associated image, if present.
        if (item.image_path) {
          const { error: storageError } = await client.storage
            .from("opportunity-images")
            .remove([item.image_path]);

          if (storageError) {
            message("Post deleted, but image cleanup failed: " +
              storageError.message);
            return;
          }
        }

        await load();
      });

      card.appendChild(body);
      list.appendChild(card);
    }
  }

  try {
    await load();
  } catch (err) {
    message("Could not load opportunities: " + err.message);
  }
});
