document.addEventListener("DOMContentLoaded", async () => {
  const list = document.getElementById("conversationList");
  const client = window.supabaseClient;

  if (!client) {
    list.textContent = "Supabase is not connected.";
    return;
  }

  const { data: { user }, error: authError } =
    await client.auth.getUser();

  if (authError || !user) {
    window.location.href = "login.html";
    return;
  }

  let conversationIds = new Set();
  let loadVersion = 0;

  async function loadConversations() {
    const version = ++loadVersion;

    const { data, error } = await client
      .from("conversations")
      .select(`
        id,
        opportunity_id,
        requester_id,
        poster_id,
        requester_last_read_at,
        poster_last_read_at,
        created_at
      `)
      .or(`requester_id.eq.${user.id},poster_id.eq.${user.id}`)
      .order("created_at", { ascending: false });

    if (error) {
      if (version === loadVersion) {
        list.textContent = "Could not load messages: " + error.message;
      }
      return;
    }

    conversationIds = new Set((data || []).map(c => c.id));

    if (!data || data.length === 0) {
      if (version === loadVersion) {
        list.textContent = "You have no conversations yet.";
      }
      return;
    }

    const fragment = document.createDocumentFragment();

    for (const conversation of data) {
      const lastRead =
        conversation.requester_id === user.id
          ? conversation.requester_last_read_at
          : conversation.poster_last_read_at;

      let unreadQuery = client
        .from("messages")
        .select("id", { count: "exact", head: true })
        .eq("conversation_id", conversation.id)
        .neq("sender_id", user.id);

      if (lastRead) {
        unreadQuery = unreadQuery.gt("created_at", lastRead);
      }

      const [
        latestResult,
        unreadResult,
        opportunityResult
      ] = await Promise.all([
        client
          .from("messages")
          .select("body, created_at")
          .eq("conversation_id", conversation.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),

        unreadQuery,

        conversation.opportunity_id
          ? client
              .from("opportunities")
              .select("title")
              .eq("id", conversation.opportunity_id)
              .maybeSingle()
          : Promise.resolve({ data: null })
      ]);

      if (latestResult.error || unreadResult.error) {
        if (version === loadVersion) {
          list.textContent = "Could not load conversation details.";
        }
        return;
      }

      const link = document.createElement("a");
      link.className = "conversation";
      link.href =
        "chat.html?id=" + encodeURIComponent(conversation.id);

      const heading = document.createElement("h3");
      heading.textContent =
        opportunityResult.data?.title || "Opportunity conversation";

      const preview = document.createElement("p");
      preview.className = "preview";
      preview.textContent =
        latestResult.data?.body || "No messages yet";

      link.append(heading, preview);

      const unread = unreadResult.count || 0;

      if (unread > 0) {
        const badge = document.createElement("span");
        badge.textContent = `${unread} unread`;

        Object.assign(badge.style, {
          display: "inline-block",
          background: "#22c55e",
          color: "#142d4e",
          borderRadius: "16px",
          padding: "4px 10px",
          fontSize: "12px",
          fontWeight: "bold",
          marginTop: "8px"
        });

        link.appendChild(badge);
      }

      if (latestResult.data) {
        const time = document.createElement("small");
        time.textContent = new Date(
          latestResult.data.created_at
        ).toLocaleString();

        link.appendChild(time);
      }

      fragment.appendChild(link);
    }

    if (version === loadVersion) {
      list.replaceChildren(fragment);
    }
  }

  function showNotification() {
    const notice = document.createElement("div");
    notice.setAttribute("role", "status");
    notice.textContent = "New message received";

    Object.assign(notice.style, {
      position: "fixed",
      top: "16px",
      left: "16px",
      right: "16px",
      zIndex: "9999",
      padding: "16px",
      borderRadius: "12px",
      background: "#142d4e",
      color: "#ffffff"
    });

    document.body.appendChild(notice);
    setTimeout(() => notice.remove(), 6000);
  }

  await loadConversations();

  client
    .channel("zenvora-inbox-" + user.id)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "messages"
      },
      async (payload) => {
        const message = payload.new;

        if (message.sender_id === user.id) return;

        if (conversationIds.has(message.conversation_id)) {
          showNotification();
        }

        await loadConversations();
      }
    )
    .subscribe();
});