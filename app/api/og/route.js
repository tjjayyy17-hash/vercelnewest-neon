import { cleanContractId } from "../../lib/moonshot";

export const dynamic = "force-dynamic";
export const revalidate = 600;

const DEFAULT_OG_IMAGE_ORIGIN = "https://moonshot-listing-vdm.vercel.app";

export async function GET(request) {
  const incoming = new URL(request.url);
  const contractId =
    cleanContractId(incoming.searchParams.get("ca")) ||
    cleanContractId(incoming.searchParams.get("contract_id")) ||
    cleanContractId(incoming.searchParams.get("contract")) ||
    cleanContractId(incoming.searchParams.get("id"));

  if (!contractId) {
    return new Response("Missing contract id. Use /api/og?ca=<contract_id>.", { status: 400 });
  }

  const target = new URL("/api/og", ogImageOrigin());
  for (const [key, value] of incoming.searchParams.entries()) {
    target.searchParams.append(key, value);
  }
  target.searchParams.set("ca", contractId);
  if (!target.searchParams.has("v")) {
    target.searchParams.set("v", "6");
  }

  const upstream = await fetch(target, {
    headers: {
      accept: "image/png,image/*,*/*;q=0.8"
    },
    redirect: "follow",
    next: { revalidate: 600 }
  });

  const headers = new Headers();
  headers.set("Content-Type", upstream.headers.get("content-type") || "image/png");
  headers.set(
    "Cache-Control",
    upstream.headers.get("cache-control") || "public, s-maxage=600, stale-while-revalidate=3600"
  );

  if (!upstream.ok) {
    return new Response(await upstream.text(), {
      status: upstream.status,
      headers
    });
  }

  return new Response(upstream.body, {
    status: upstream.status,
    headers
  });
}

function ogImageOrigin() {
  try {
    return new URL(process.env.OG_IMAGE_ORIGIN || DEFAULT_OG_IMAGE_ORIGIN).origin;
  } catch (_) {
    return DEFAULT_OG_IMAGE_ORIGIN;
  }
}
