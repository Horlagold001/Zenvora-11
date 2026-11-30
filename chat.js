
document.addEventListener("DOMContentLoaded", async () => {
  const client = window.supabaseClient;

  const history = document.getElementById("chatHistory");
  const status = document.getElementById("chatStatus");
  const title = document.getElementById("chatTitle");
  const form = document.getElementById("chatForm");
  const input = document.getElementById("chatInput");

  const send =
    document.getElementById("chatSend") ||
    form?.querySelector('button[type="submit"]') ||
    form?.querySelector('input[type="submit"]') ||
    form?.querySelector("button");

  const missing = [];

  if (!client) missing.push("supabaseClient");
  if (!history) missing.push("chatHistory");
  if (!status) missing.push("chatStatus");
  if (!form) missing.push("chatForm");
  if (!input) missing.push("chatInput");
  if (!send) missing.push("send button");

  if (missing.length) {
    console.error("Missing chat elements:", missing);

    if (status) {
      status.textContent = "Missing: " + missing.join(", ");
    }

    return;
  }

  const params = new URLSearchParams(window.location.search);

  const conversationId =
    params.get("id") ||
    params.get("conversation_id") ||
    params.get("conversationId");

  if (!conversationId) {
    status.textContent = "Conversation ID is missing.";
    return;
  }

  const { data: auth, error: authError } =
    await client.auth.getUser();

  if (authError || !auth?.user) {
    status.textContent = "Please log in to open this conversation.";
    return;
  }

  const userId = auth.user.id;

  const { data: conversation, error: conversationError } =
    await client
      .from("conversations")
      .select("id, requester_id, poster_id")
      .eq("id", conversationId)
      .maybeSingle();

  if (
    conversationError ||
    !conversation ||
    ![conversation.requester_id, conversation.poster_id].includes(userId)
  ) {
    console.error("Conversation access error:", conversationError);
    status.textContent = "Conversation unavailable.";
    return;
  }

  if (title) {
    title.textContent = "Zenvora Messages";
  }

  const panel = document.createElement("section");
  panel.className = "contact-exchange-panel";

  const heading = document.createElement("h3");
  heading.textContent = "Contact Exchange";

  const exchangeStatus = document.createElement("p");
  exchangeStatus.setAttribute("role", "status");

  const controls = document.createElement("div");
  controls.className = "exchange-controls";

  panel.append(heading, exchangeStatus, controls);
form.before(panel);

// Make Contact Exchange collapsible.
const toggle = document.createElement("button");
toggle.type = "button";
toggle.className = "exchange-toggle";
toggle.setAttribute("aria-expanded", "false");

const label = document.createElement("span");
label.textContent = "Contact Exchange";

const arrow = document.createElement("span");
arrow.className = "exchange-arrow";
arrow.textContent = "⌄";
arrow.setAttribute("aria-hidden", "true");

toggle.append(label, arrow);
heading.replaceWith(toggle);

exchangeStatus.hidden = true;
controls.hidden = true;

toggle.addEventListener("click", () => {
  const opening =
    toggle.getAttribute("aria-expanded") !== "true";

  toggle.setAttribute("aria-expanded", String(opening));
  exchangeStatus.hidden = !opening;
  controls.hidden = !opening;
});

  let activeRequest = null;
  let busy = false;
  let channel = null;

  function friendlyError(error) {
    const message = error?.message || String(error || "");

    if (message.includes("FREE_MESSAGE_LIMIT")) {
      return "Free account message limit reached. Upgrade to continue.";
    }

    if (message.includes("CONTACT_DETAILS_BLOCKED")) {
      return "Contact details cannot be shared in Free chat messages. Use Contact Exchange.";
    }

    return message || "Something went wrong. Please try again.";
  }

  async function rpc(name, args, allowWaiting = false) {
    try {
      const { data, error } = await client.rpc(name, args);

      if (error) {
        const message = error.message || "";

        // Expected database response when only one person
        // has submitted contact details.
        if (
          allowWaiting &&
          message.includes(
            "Waiting for both participants to submit contact details"
          )
        ) {
          return { ok: true, waiting: true, data: null };
        }

        console.error(
          "RPC ERROR " + name + ": " +
          JSON.stringify({
            code: error.code,
            message: error.message,
            details: error.details,
            hint: error.hint
          })
        );

        return {
          ok: false,
          error: friendlyError(error)
        };
      }

      return { ok: true, data };
    } catch (error) {
      console.error(
        "RPC REQUEST FAILED " + name + ": " +
        (error?.message || String(error))
      );

      return {
        ok: false,
        error: "Could not complete the request. Please try again."
      };
    }
  }

  function button(label, action) {
    const el = document.createElement("button");
    el.type = "button";
    el.textContent = label;
    el.addEventListener("click", action);
    controls.appendChild(el);
    return el;
  }

  function field(label, type) {
    const wrapper = document.createElement("label");
    wrapper.textContent = label;

    const el = document.createElement("input");
    el.type = type;
    el.maxLength = 250;

    wrapper.appendChild(el);
    controls.appendChild(wrapper);

    return el;
  }

  async function loadMessages() {
    const { data, error } = await client
      .from("messages")
      .select("id, sender_id, body, created_at")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Message loading error:", error);
      status.textContent = "Could not load messages.";
      return;
    }

    history.replaceChildren();

    for (const message of data || []) {
      const bubble = document.createElement("div");

      bubble.className = message.sender_id === userId
        ? "chat-message own-message"
        : "chat-message received-message";

      const body = document.createElement("p");
      body.textContent = message.body;

      const time = document.createElement("small");
      time.textContent =
        new Date(message.created_at).toLocaleString();

      bubble.append(body, time);
      history.appendChild(bubble);
    }

    history.scrollTop = history.scrollHeight;

    await rpc("mark_conversation_read", {
      p_conversation_id: conversationId
    });
  }

  async function revealDetails() {
    if (!activeRequest || activeRequest.status !== "accepted") {
      return;
    }

    const result = await rpc(
      "get_contact_exchange_details",
      { p_request_id: activeRequest.id },
      true
    );

    if (!result.ok) {
      exchangeStatus.textContent =
        "Could not load shared details: " + result.error;
      return;
    }

    if (result.waiting) {
      exchangeStatus.textContent =
        "Waiting for both participants to submit their contact details.";
      return;
    }

    const row = Array.isArray(result.data)
      ? result.data[0]
      : result.data;

    if (!row) {
      exchangeStatus.textContent =
        "Waiting for the other participant's details.";
      return;
    }

    const lines = [];

    if (row.phone) lines.push("Phone: " + row.phone);
    if (row.email) lines.push("Email: " + row.email);
    if (row.external_link) lines.push("Link: " + row.external_link);

    exchangeStatus.textContent = lines.length
      ? lines.join(" | ")
      : "No shared contact details are available.";
  }

  async function respond(name) {
    if (busy || !activeRequest) return;

    busy = true;

    try {
      const result = await rpc(name, {
        p_request_id: activeRequest.id
      });

      if (!result.ok) {
        exchangeStatus.textContent = result.error;
        return;
      }

      await loadExchange();
    } finally {
      busy = false;
    }
  }

  async function loadExchange() {
    const { data, error } = await client
      .from("contact_exchange_requests")
      .select("id, requester_id, recipient_id, status, created_at")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error("Exchange loading error:", error);
      exchangeStatus.textContent = friendlyError(error);
      return;
    }

    activeRequest = data || null;
    controls.replaceChildren();

    if (!activeRequest || activeRequest.status === "declined") {
      exchangeStatus.textContent = activeRequest
        ? "Previous request declined."
        : "Request a mutual contact exchange.";

      button("Request Contact Exchange", async () => {
        if (busy) return;

        busy = true;

        try {
          const result = await rpc("request_contact_exchange", {
            p_conversation_id: conversationId
          });

          if (!result.ok) {
            exchangeStatus.textContent = result.error;
            return;
          }

          await loadExchange();
        } finally {
          busy = false;
        }
      });

      return;
    }

    if (activeRequest.status === "pending") {
      if (activeRequest.recipient_id === userId) {
        exchangeStatus.textContent =
          "The other participant requested a contact exchange.";

        button("Accept", () => respond("accept_contact_exchange"));
        button("Decline", () => respond("decline_contact_exchange"));
      } else {
        exchangeStatus.textContent =
          "Waiting for the other participant to respond.";
      }

      return;
    }

    if (activeRequest.status !== "accepted") {
      exchangeStatus.textContent = "Contact exchange unavailable.";
      return;
    }

    exchangeStatus.textContent =
      "Exchange accepted. Both participants must submit their details before they can be viewed.";

    const phone = field("Phone number", "tel");
    const email = field("Email address", "email");
    const link = field("External link", "url");

    button("Submit Contact Details", async () => {
      if (busy || !activeRequest) return;

      const phoneValue = phone.value.trim();
      const emailValue = email.value.trim();
      const linkValue = link.value.trim();

      if (!phoneValue && !emailValue && !linkValue) {
        exchangeStatus.textContent =
          "Enter at least one contact detail.";
        return;
      }

      if (!email.checkValidity() || !link.checkValidity()) {
        exchangeStatus.textContent =
          "Enter a valid email address or URL.";
        return;
      }

      busy = true;

      try {
        const result = await rpc("submit_contact_details", {
          p_request_id: activeRequest.id,
          p_phone: phoneValue || null,
          p_email: emailValue || null,
          p_external_link: linkValue || null
        });

        if (!result.ok) {
          exchangeStatus.textContent =
            "Submission failed: " + result.error;
          return;
        }

        exchangeStatus.textContent =
          "Your contact details were submitted successfully.";

        await revealDetails();
      } finally {
        busy = false;
      }
    });

    button("View Shared Details", revealDetails);
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const body = input.value.trim();
    if (!body || busy) return;

    busy = true;
    send.disabled = true;

    try {
      const { error } = await client.from("messages").insert({
        conversation_id: conversationId,
        sender_id: userId,
        body
      });

      if (error) {
        console.error("Message sending error:", error);
        status.textContent = friendlyError(error);
        return;
      }

      input.value = "";
      await loadMessages();
    } finally {
      busy = false;
      send.disabled = false;
    }
  });

  await loadMessages();
  await loadExchange();

  channel = client
    .channel("chat-" + conversationId)
    .on("postgres_changes", {
      event: "*",
      schema: "public",
      table: "messages",
      filter: "conversation_id=eq." + conversationId
    }, loadMessages)
    .on("postgres_changes", {
      event: "*",
      schema: "public",
      table: "contact_exchange_requests",
      filter: "conversation_id=eq." + conversationId
    }, loadExchange)
    .subscribe((state) => {
      console.log("Zenvora chat realtime:", state);
    });

  window.addEventListener("pagehide", () => {
    if (channel) client.removeChannel(channel);
  });
});
