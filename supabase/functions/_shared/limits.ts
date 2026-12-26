const CALLS_PER_CALLER = 100;
const CALLS_IN_TOTAL = 500;
const TIMEOUT_MS = 5_000;

type Options = { url: string; serviceKey: string; fetcher?: typeof fetch };

const encode = (text: string) => new TextEncoder().encode(text);

async function hashCaller(request: Request, secret: string): Promise<string> {
  const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const day = new Date().toISOString().slice(0, 10);
  const key = await crypto.subtle.importKey("raw", encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, encode(`${day} ${address}`));
  return [...new Uint8Array(signature)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

// The total limit is the real spending cap. The caller limit only stops one phone using it all,
// because an address can be shared or faked.
export function createLimiter({ url, serviceKey, fetcher = fetch }: Options) {
  return async function allow(request: Request): Promise<boolean> {
    const response = await fetcher(`${url}/rest/v1/rpc/use_talk_call`, {
      method: "POST",
      headers: { apikey: serviceKey, authorization: `Bearer ${serviceKey}`, "content-type": "application/json" },
      body: JSON.stringify({
        caller_hash: await hashCaller(request, serviceKey),
        caller_limit: CALLS_PER_CALLER,
        total_limit: CALLS_IN_TOTAL,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`Limit check failed with status ${response.status}`);
    return (await response.json()) === true;
  };
}
