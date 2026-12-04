async function requestReels(path, options) {
  let response;
  try {
    response = await fetch(path, options);
  } catch (error) {
    if (options?.signal?.aborted) throw error;
    throw new Error("Could not reach the Reels API.", { cause: error });
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    throw new Error(data?.error ?? "The Reels API is unavailable.");
  }
  return data;
}

export async function loadReels(signal) {
  const data = await requestReels("/api/reels", { signal });
  if (!Array.isArray(data)) throw new Error("The Reels API returned an invalid list.");
  return data;
}

export async function endorseReel(id) {
  const data = await requestReels(`/api/v2/reels/${encodeURIComponent(id)}/endorse`, { method: "PATCH" });
  if (!Number.isInteger(data.endorsements) || data.endorsements < 0) {
    throw new Error("The Reels API returned an invalid count.");
  }
  return data.endorsements;
}
