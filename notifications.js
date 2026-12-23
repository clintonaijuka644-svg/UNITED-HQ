const SUPABASE_URL = "https://qmhhiggazbfekxspcogt.supabase.co";
const SUPABASE_KEY = "sb_publishable_1fyQLrapatb2aoIUAbgNyw_SdNr3Bl2";

const notificationDB = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

const bell = document.getElementById("notificationBell");
const panel = document.getElementById("notificationPanel");
const countBadge = document.getElementById("notificationCount");
const notificationList = document.getElementById("notificationList");
const notificationSummary = document.getElementById("notificationSummary");

let notificationUser = null;

function showNotificationMessage(message) {
  notificationList.innerHTML = "";

  const p = document.createElement("p");
  p.className = "notification-empty";
  p.textContent = message;

  notificationList.appendChild(p);
}

function addNotification(title, detail, time) {
  const link = document.createElement("a");
  link.className = "notification-item";
  link.href = "messages.html";

  const heading = document.createElement("strong");
  heading.textContent = title;

  const description = document.createElement("div");
  description.textContent = detail;

  const date = document.createElement("small");
  date.textContent = time
    ? new Date(time).toLocaleString()
    : "New update";

  link.append(heading, description, date);
  notificationList.appendChild(link);
}

async function loadNotifications() {
  const { data: authData, error: authError } =
    await notificationDB.auth.getUser();

  if (authError || !authData.user) {
    notificationUser = null;
    countBadge.hidden = true;
    notificationSummary.textContent = "Sign in to view updates";
    showNotificationMessage("Please sign in to view your notifications.");
    return;
  }

  notificationUser = authData.user;

  const userId = notificationUser.id;

  const { data: conversations, error: conversationError } =
    await notificationDB
      .from("uhq_conversations")
      .select("id,user_one_id,user_two_id")
      .or(`user_one_id.eq.${userId},user_two_id.eq.${userId}`);

  if (conversationError) {
    console.error(conversationError);
    showNotificationMessage("Could not load notifications.");
    return;
  }

  const conversationIds = (conversations || []).map(c => c.id);

  let messages = [];
  let reads = [];

  if (conversationIds.length > 0) {
    const [messageResult, readResult] = await Promise.all([
      notificationDB
        .from("uhq_messages")
        .select("id,conversation_id,sender_id,body,created_at")
        .in("conversation_id", conversationIds)
        .neq("sender_id", userId)
        .order("created_at", { ascending: false })
        .limit(200),

      notificationDB
        .from("uhq_message_reads")
        .select("conversation_id,last_read_at")
        .eq("user_id", userId)
        .in("conversation_id", conversationIds)
    ]);

    if (messageResult.error) console.error(messageResult.error);
    if (readResult.error) console.error(readResult.error);

    messages = messageResult.data || [];
    reads = readResult.data || [];
  }

  const readMap = new Map(
    reads.map(r => [r.conversation_id, new Date(r.last_read_at).getTime()])
  );

  const conversationMap = new Map(
    (conversations || []).map(c => [
      c.id,
      c.user_one_id === userId ? c.user_two_id : c.user_one_id
    ])
  );

  const unreadMessages = messages.filter(message => {
    const lastRead = readMap.get(message.conversation_id) || 0;
    return new Date(message.created_at).getTime() > lastRead;
  });

  const latestByConversation = new Map();

  unreadMessages.forEach(message => {
    if (!latestByConversation.has(message.conversation_id)) {
      latestByConversation.set(message.conversation_id, message);
    }
  });

  const { data: requests, error: requestError } =
    await notificationDB
      .from("uhq_message_requests")
      .select("id,sender_id,created_at")
      .eq("recipient_id", userId)
      .eq("status", "pending")
      .order("created_at", { ascending: false });

  if (requestError) console.error(requestError);

  const pendingRequests = requests || [];

  const otherUserIds = [
    ...new Set([
      ...Array.from(latestByConversation.values()).map(
        m => conversationMap.get(m.conversation_id)
      ),
      ...pendingRequests.map(r => r.sender_id)
    ].filter(Boolean))
  ];

  let profiles = [];

  if (otherUserIds.length > 0) {
    const { data, error } = await notificationDB
      .from("uhq_profiles")
      .select("id,full_name,username")
      .in("id", otherUserIds);

    if (error) console.error(error);
    profiles = data || [];
  }

  const profileMap = new Map(profiles.map(p => [p.id, p]));

  const totalUnread = unreadMessages.length + pendingRequests.length;

  countBadge.textContent =
    totalUnread > 99 ? "99+" : String(totalUnread);

  countBadge.hidden = totalUnread === 0;

  notificationSummary.textContent =
    totalUnread === 0
      ? "You're all caught up"
      : `${totalUnread} unread update${totalUnread === 1 ? "" : "s"}`;

  notificationList.innerHTML = "";

  if (totalUnread === 0) {
    showNotificationMessage("You're all caught up. No new notifications.");
    return;
  }

  pendingRequests.forEach(request => {
    const profile = profileMap.get(request.sender_id);
    const name = profile?.full_name || profile?.username || "A member";

    addNotification(
      "New message request",
      `${name} wants to connect with you.`,
      request.created_at
    );
  });

  latestByConversation.forEach(message => {
    const otherUserId = conversationMap.get(message.conversation_id);
    const profile = profileMap.get(otherUserId);
    const name = profile?.full_name || profile?.username || "A member";

    addNotification(
      "New message",
      `${name}: ${message.body || "Sent you a message."}`,
      message.created_at
    );
  });
}

bell?.addEventListener("click", async () => {
  const opening = panel.hidden;

  panel.hidden = !opening;
  bell.setAttribute("aria-expanded", String(opening));

  if (opening) {
    await loadNotifications();
  }
});

document.addEventListener("click", event => {
  if (
    panel &&
    bell &&
    !panel.contains(event.target) &&
    !bell.contains(event.target)
  ) {
    panel.hidden = true;
    bell.setAttribute("aria-expanded", "false");
  }
});

loadNotifications();
setInterval(loadNotifications, 5000);

window.addEventListener("focus", loadNotifications);

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) loadNotifications();
});
