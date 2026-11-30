
document.addEventListener("DOMContentLoaded", async () => {
  const client = window.supabaseClient;
  const status = document.getElementById("chatStatus");
  const name = document.getElementById("communityName");
  const messages = document.getElementById("chatMessages");
  const form = document.getElementById("chatForm");
  const input = document.getElementById("chatInput");
  const send = document.getElementById("sendMessage");
  const refresh = document.getElementById("refreshChat");

  const id = new URLSearchParams(location.search).get("id");

  if (!client || !id || !status || !name || !messages ||
      !form || !input || !send || !refresh) {
    if (status) status.textContent = "Invalid community or connection.";
    return;
  }

  let user;
  let realtimeChannel;

  // STYLES
  const styles = document.createElement("style");
  styles.textContent = `
    .members-toggle {
      margin-top: 14px;
      padding: 10px 16px;
      border: 1px solid #8bb7ed;
      border-radius: 25px;
      background: #eaf2ff;
      color: #245a94;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
    }

    .members-panel {
      margin: 14px 12px;
      padding: 16px;
      background: #fff;
      border: 1px solid #dce6f1;
      border-radius: 16px;
      box-shadow: 0 5px 20px rgba(20,45,78,.08);
    }

    .members-panel[hidden] {
      display: none;
    }

    .members-panel-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 12px;
    }

    .members-panel-header h2 {
      margin: 0;
      font-size: 18px;
      color: #142d4e;
    }

    .members-close {
      border: 0;
      background: #edf2f8;
      color: #245a94;
      border-radius: 50%;
      width: 34px;
      height: 34px;
      font-size: 20px;
      cursor: pointer;
    }

    .members-subtitle {
      font-size: 12px;
      color: #718096;
      margin: 0 0 12px;
    }

    .community-member-item {
      display: flex;
      align-items: center;
      gap: 11px;
      padding: 11px 0;
      border-top: 1px solid #edf1f6;
    }

    .community-member-avatar {
      width: 40px;
      height: 40px;
      flex-shrink: 0;
      border-radius: 50%;
      background: #eaf2ff;
      color: #245a94;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
    }

    .community-member-info {
      flex: 1;
      min-width: 0;
    }

    .community-member-name {
      display: block;
      font-size: 14px;
      font-weight: 700;
      color: #142d4e;
      overflow-wrap: anywhere;
    }

    .community-member-username {
      display: block;
      font-size: 12px;
      color: #718096;
      margin-top: 3px;
    }

    .community-owner-badge {
      padding: 5px 9px;
      border-radius: 20px;
      background: #fff3d8;
      color: #956313;
      font-size: 10px;
      font-weight: 700;
    }

    .community-joined-date {
      display: block;
      font-size: 10px;
      color: #8995a5;
      margin-top: 4px;
    }
  `;
  document.head.appendChild(styles);

  // MEMBERS BUTTON
  const membersButton = document.createElement("button");
  membersButton.type = "button";
  membersButton.className = "members-toggle";
  membersButton.textContent = "Members";

  // MEMBERS PANEL
  const membersPanel = document.createElement("section");
  membersPanel.className = "members-panel";
  membersPanel.hidden = true;

  const panelHeader = document.createElement("div");
  panelHeader.className = "members-panel-header";

  const panelTitle = document.createElement("h2");
  panelTitle.textContent = "Community members";

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.className = "members-close";
  closeButton.textContent = "×";
  closeButton.setAttribute("aria-label", "Close member list");

  panelHeader.append(panelTitle, closeButton);

  const membersSubtitle = document.createElement("p");
  membersSubtitle.className = "members-subtitle";

  const membersList = document.createElement("div");

  membersPanel.append(
    panelHeader,
    membersSubtitle,
    membersList
  );

  // INSERT BUTTON ABOVE MESSAGES
  messages.parentNode.insertBefore(membersButton, messages);
  messages.parentNode.insertBefore(membersPanel, messages);

  membersButton.addEventListener("click", async () => {
    membersPanel.hidden = !membersPanel.hidden;
    membersButton.setAttribute(
      "aria-expanded",
      String(!membersPanel.hidden)
    );

    if (!membersPanel.hidden) {
      try {
        await loadMembers();
      } catch (error) {
        membersSubtitle.textContent =
          "Could not load members: " + error.message;
      }
    }
  });

  closeButton.addEventListener("click", () => {
    membersPanel.hidden = true;
    membersButton.setAttribute("aria-expanded", "false");
  });

  // LOAD MEMBERS
  async function loadMembers() {
    const { data, error } = await client.rpc(
      "get_community_members",
      { p_community_id: id }
    );

    if (error) throw error;

    membersList.replaceChildren();

    const members = data || [];

    membersButton.textContent =
      "👥 Members (" + members.length + ")";

    membersSubtitle.textContent =
      members.length + " members in this community";

    if (members.length === 0) {
      const empty = document.createElement("p");
      empty.textContent = "No members found.";
      membersList.appendChild(empty);
      return;
    }

    members.forEach(member => {
      const item = document.createElement("div");
      item.className = "community-member-item";

      const displayName =
        member.display_name || "Zenvora member";

      const avatar = document.createElement("div");
      avatar.className = "community-member-avatar";
      avatar.textContent = displayName.charAt(0).toUpperCase();

      const info = document.createElement("div");
      info.className = "community-member-info";

      const memberName = document.createElement("span");
      memberName.className = "community-member-name";
      memberName.textContent = displayName;

      info.appendChild(memberName);

      if (member.username) {
        const username = document.createElement("span");
        username.className = "community-member-username";
        username.textContent = "@" + member.username;
        info.appendChild(username);
      }

      if (member.joined_at) {
        const joined = document.createElement("span");
        joined.className = "community-joined-date";
        joined.textContent =
          "Joined " +
          new Date(member.joined_at).toLocaleDateString();
        info.appendChild(joined);
      }

      item.append(avatar, info);

      if (member.role === "owner") {
        const badge = document.createElement("span");
        badge.className = "community-owner-badge";
        badge.textContent = "OWNER";
        item.appendChild(badge);
      }

      membersList.appendChild(item);
    });
  }

  // LOAD MESSAGES
  async function loadMessages() {
    const { data, error } = await client
      .from("community_messages")
      .select("sender_id, body, created_at")
      .eq("community_id", id)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) throw error;

    messages.replaceChildren();

    if (!data || data.length === 0) {
      status.textContent =
        "No messages yet. Start the conversation.";
      return;
    }

    [...data].reverse().forEach(message => {
      const card = document.createElement("article");
      card.className = "opportunity-card";

      const body = document.createElement("div");
      body.className = "opportunity-card-body";

      const sender = document.createElement("strong");
      sender.textContent =
        message.sender_id === user.id
          ? "You"
          : "Community member";

      const text = document.createElement("p");
      text.textContent = message.body;

      const time = document.createElement("small");
      time.textContent =
        new Date(message.created_at).toLocaleString();

      body.append(sender, text, time);
      card.appendChild(body);
      messages.appendChild(card);
    });

    status.textContent = "";
  }

  // AUTHENTICATION AND MEMBERSHIP
  try {
    const { data: auth, error: authError } =
      await client.auth.getSession();

    if (authError) throw authError;
    if (!auth.session) throw new Error("Please sign in.");

    user = auth.session.user;

    const { data: membership, error: memberError } =
      await client
        .from("community_members")
        .select("role")
        .eq("community_id", id)
        .eq("user_id", user.id)
        .maybeSingle();

    if (memberError) throw memberError;
    if (!membership) {
      throw new Error("Join this community before opening its chat.");
    }

    const { data: community, error: communityError } =
      await client
        .from("communities")
        .select("name")
        .eq("id", id)
        .single();

    if (communityError) throw communityError;

    name.textContent = community.name + " · Group chat";
    form.hidden = false;
    refresh.disabled = false;

    await Promise.all([
      loadMembers(),
      loadMessages()
    ]);

  } catch (error) {
    status.textContent =
      "Could not open chat: " + error.message;
    return;
  }

  // SEND MESSAGE
  form.addEventListener("submit", async event => {
    event.preventDefault();

    const body = input.value.trim();
    if (!body) return;

    send.disabled = true;
    status.textContent = "Sending...";

    try {
      const { error } = await client
        .from("community_messages")
        .insert({
          community_id: id,
          sender_id: user.id,
          body: body
        });

      if (error) throw error;

      input.value = "";
      await loadMessages();

    } catch (error) {
      status.textContent =
        "Could not send: " + error.message;
    } finally {
      send.disabled = false;
    }
  });

  // REFRESH
  refresh.addEventListener("click", async () => {
    refresh.disabled = true;

    try {
      await Promise.all([
        loadMessages(),
        loadMembers()
      ]);
    } catch (error) {
      status.textContent =
        "Could not refresh: " + error.message;
    } finally {
      refresh.disabled = false;
    }
  });

  // REAL-TIME MESSAGES
  realtimeChannel = client
    .channel("community-chat-" + id)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "community_messages",
        filter: "community_id=eq." + id
      },
      async () => {
        try {
          await loadMessages();
        } catch (error) {
          console.error("Message update error:", error);
        }
      }
    )
    .subscribe();

  // CLEANUP
  window.addEventListener("pagehide", () => {
    if (realtimeChannel) {
      client.removeChannel(realtimeChannel);
    }
  });
});
