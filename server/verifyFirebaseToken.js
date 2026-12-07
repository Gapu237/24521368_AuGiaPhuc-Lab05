export function requireFirebaseToken(verifyToken) {
  return async (request, response, next) => {
    const bearer = /^Bearer ([^\s,]+)$/i.exec(request.get("Authorization") ?? "");
    if (!bearer) {
      return response.status(401).json({ error: "A Firebase ID token is required." });
    }
    if (!verifyToken) {
      return response.status(503).json({ error: "Live chat is not configured." });
    }

    let claims;
    try {
      claims = await verifyToken(bearer[1], true);
    } catch {
      return response.status(401).json({ error: "Invalid Firebase ID token." });
    }

    if (typeof claims?.uid !== "string" || !claims.uid.trim() || claims.uid.length > 128) {
      return response.status(401).json({ error: "Invalid Firebase ID token." });
    }

    request.chatSender = {
      senderUid: claims.uid,
      senderName: (typeof claims.name === "string" && claims.name.trim().slice(0, 120)) || "Chat member",
      role: claims.role === "admin" ? "admin" : "member"
    };
    next();
  };
}
