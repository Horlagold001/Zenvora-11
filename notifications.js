document.addEventListener("DOMContentLoaded", async () => {
  const client = window.supabaseClient;

  if (!client) {
    console.error("Supabase is not connected.");
    return;
  }

  const {
    data: { user },
    error: authError
  } = await client.auth.getUser();

  if (authError || !user) return;

  // Find the Messages link in the navigation.
  const links = document.querySelectorAll(
    'a[href="messages.html"]'
  );

  if (links.length === 0) return;

  const dots = [];

  links.forEach((link) => {
    if (link.querySelector(".message-dot")) return;

    const dot = document.createElement("span");
    dot.className = "message-dot";
    dot.setAttribute("aria-label", "Unread messages");
    dot.title = "Unread messages";
    dot.hidden = true;

    Object.assign(dot.style, {
      display: "inline-block",
      width: "10px",
      height: "10px",
      marginLeft: "8px",
      borderRadius: "50%",
      backgroundColor: "#22c55e",
      verticalAlign: "middle"
    });

    link.appendChild(dot);
    dots.push(dot);
  });

  async function updateUnreadDot() {
    const { data, error } = await client.rpc(
      "get_unread_message_count"
    );

    if (error) {
      console.error("Unread count error:", error);
      return;
    }

    const hasUnread = Number(data || 0) > 0;

    dots.forEach((dot) => {
      dot.hidden = !hasUnread;
      dot.style.display = hasUnread
        ? "inline-block"
        : "none";
    });
  }

  // Check immediately when the page opens.
  await updateUnreadDot();

  // Refresh periodically and when the user returns to the page.
  setInterval(updateUnreadDot, 30000);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) updateUnreadDot();
  });

  // Refresh when a new message arrives.
  client
    .channel("zenvora-notifications-" + user.id)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "messages"
      },
      () => updateUnreadDot()
    )
    .subscribe();
});