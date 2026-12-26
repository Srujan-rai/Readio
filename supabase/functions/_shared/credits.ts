const TIMEOUT_MS = 5_000;

export type Credit = {
  packId: string;
  missionId: string;
  pages: number;
  proof: "correction" | "question" | "readAloud";
  points: number;
};

type Options = { url: string; serviceKey: string; fetcher?: typeof fetch };

// Saves points for a logged-in reader. Returns false for guests and when saving fails.
export function createCreditSaver({ url, serviceKey, fetcher = fetch }: Options) {
  return async function saveCredit(request: Request, credit: Credit): Promise<boolean> {
    const authorization = request.headers.get("authorization");
    if (!authorization) return false;

    // Supabase checks the token, so a reader can only earn points for their own account.
    const who = await fetcher(`${url}/auth/v1/user`, {
      headers: { apikey: serviceKey, authorization },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const reader = who.ok ? (await who.json()).id : null;
    if (!reader) return false;

    const { packId, missionId, pages, proof, points } = credit;
    const saved = await fetcher(`${url}/rest/v1/rpc/record_credit`, {
      method: "POST",
      headers: { apikey: serviceKey, authorization: `Bearer ${serviceKey}`, "content-type": "application/json" },
      body: JSON.stringify({
        reader,
        pack: packId,
        mission: missionId,
        mission_pages: pages,
        correction_points: proof === "correction" ? points : 0,
        question_points: proof === "question" ? points : 0,
        read_aloud_points: proof === "readAloud" ? points : 0,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return saved.ok;
  };
}
