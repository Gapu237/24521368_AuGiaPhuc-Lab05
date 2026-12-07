async function chatRequest(path, options) {
  let response;
  try {
    response = await fetch(`/api/v2/${path}`, options);
  } catch (error) {
    if (options?.signal?.aborted) throw error;
    throw new Error("Could not reach the Chat API.", { cause: error });
  }

  const result = await response.json().catch(() => null);
  if (!response.ok || result === null) {
    throw new Error(result?.error ?? "Chat is temporarily unavailable.");
  }
  return result;
}

export function getChatStatus(signal) {
  return chatRequest("chat/status", { signal });
}

async function roomRequest(roomId, user, options = {}) {
  options.signal?.throwIfAborted();
  const token = await user.getIdToken();
  options.signal?.throwIfAborted();
  return chatRequest(`rooms/${encodeURIComponent(roomId)}/messages`, {
    ...options,
    headers: { ...options.headers, Authorization: `Bearer ${token}` }
  });
}

export function loadRoomMessages(roomId, user, signal) {
  return roomRequest(roomId, user, { signal });
}

export function sendRoomMessage(roomId, user, text, signal) {
  return roomRequest(roomId, user, {
    ...(signal && { signal }),
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text })
  });
}
