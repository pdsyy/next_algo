import { getAccount, ACCOUNTS } from "./service.mjs";

export const dynamic = "force-dynamic";
export async function GET(request) {
  const key = new URL(request.url).searchParams.get("account");
  if (!key || !Object.prototype.hasOwnProperty.call(ACCOUNTS, key)) {
    return Response.json({ error: "Invalid Hydro account" }, { status: 400 });
  }
  try {
    const result = await getAccount(key);
    if (!result.points.length) throw new Error("No data");
    return Response.json(result, { headers: { "Cache-Control": "public, max-age=60, s-maxage=900" } });
  } catch {
    return Response.json(
      { error: "Myfxbook unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
