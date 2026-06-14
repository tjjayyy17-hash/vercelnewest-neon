export const SAMPLE_CONTRACT_ID = "hf34pZHnV4entu9bdp4pFEmeKpivEUeSUhASgWopump";

const DEFAULT_BACKEND_ORIGIN = "https://portal-moonshot.top";
const DEFAULT_DESCRIPTION = "Your vote could send it to the Moon";
const DEFAULT_TITLE = "Moonshot - Vote for your token to get listed!";
const CONTRACT_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,255}$/;

export function cleanContractId(value) {
  let contractId = String(value || "").trim();
  try {
    contractId = decodeURIComponent(contractId);
  } catch (_) {
    return "";
  }
  return CONTRACT_ID_PATTERN.test(contractId) ? contractId : "";
}

export function backendVoteURL(contractId) {
  return new URL(`/vote/${encodeURIComponent(contractId)}`, backendOrigin()).toString();
}

export async function fetchVoteMeta(contractId) {
  const clean = cleanContractId(contractId);
  const fallback = fallbackVoteMeta(clean);
  if (!clean) {
    return fallback;
  }

  try {
    const response = await fetch(backendVoteURL(clean), {
      headers: {
        accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "user-agent": "Twitterbot/1.0"
      },
      redirect: "follow",
      next: { revalidate: 600 }
    });

    if (!response.ok) {
      return fallback;
    }

    const html = await response.text();
    const title = cleanText(readMetaContent(html, ["og:title", "twitter:title"]) || readTitle(html) || fallback.title);
    const description = cleanText(
      readMetaContent(html, ["og:description", "twitter:description", "description"]) || fallback.description
    );
    const upstreamImage = absoluteURL(
      readMetaContent(html, ["og:image", "og:image:secure_url", "twitter:image"]),
      backendOrigin()
    );

    return {
      contractId: clean,
      title,
      description,
      tokenName: tokenNameFromTitle(title),
      backendURL: backendVoteURL(clean),
      upstreamImage
    };
  } catch (_) {
    return fallback;
  }
}

export function tokenNameFromTitle(title) {
  const cleaned = cleanText(title)
    .replace(/\s*\|\s*Moonshot\s*$/i, "")
    .replace(/\s+Listing Vote\s*$/i, "")
    .trim();
  return cleaned || "your token";
}

export function shortContractId(contractId) {
  const clean = cleanContractId(contractId);
  if (clean.length <= 14) {
    return clean;
  }
  return `${clean.slice(0, 6)}...${clean.slice(-6)}`;
}

export function siteOriginFromHeaders(headerList) {
  const host = firstHeaderValue(headerList?.get("x-forwarded-host") || headerList?.get("host"));
  if (host) {
    const proto = firstHeaderValue(headerList?.get("x-forwarded-proto")) || (host.includes("localhost") ? "http" : "https");
    return `${proto}://${host}`;
  }
  return siteOriginFromEnv();
}

export function siteOriginFromEnv() {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.VERCEL_URL ||
    "http://localhost:3000";
  try {
    const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    return new URL(withProtocol).origin;
  } catch (_) {
    return "http://localhost:3000";
  }
}

export function publicVoteURL(origin, contractId) {
  return new URL(`/vote/${encodeURIComponent(contractId)}`, origin).toString();
}

export function publicOGImageURL(origin, contractId) {
  const url = new URL("/api/og", origin);
  url.searchParams.set("ca", contractId);
  url.searchParams.set("v", "6");
  return url.toString();
}

export function tokenImageURL(contractId) {
  const template = process.env.TOKEN_IMAGE_URL_TEMPLATE || "https://static.datapi.jup.ag/images/dex-profile//{contract_id}";
  return template.replace(/\{(?:contract_id|contract|ca|id)\}/g, encodeURIComponent(contractId));
}

function fallbackVoteMeta(contractId) {
  return {
    contractId,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    tokenName: "your token",
    backendURL: contractId ? backendVoteURL(contractId) : backendOrigin(),
    upstreamImage: ""
  };
}

function backendOrigin() {
  try {
    return new URL(process.env.BACKEND_ORIGIN || DEFAULT_BACKEND_ORIGIN).origin;
  } catch (_) {
    return DEFAULT_BACKEND_ORIGIN;
  }
}

function readTitle(html) {
  return decodeEntities(String(html || "").match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "");
}

function readMetaContent(html, keys) {
  const tags = String(html || "").match(/<meta\b[^>]*>/gi) || [];
  const wanted = new Set(keys.map((key) => key.toLowerCase()));

  for (const tag of tags) {
    const key = (readAttribute(tag, "property") || readAttribute(tag, "name") || "").toLowerCase();
    if (wanted.has(key)) {
      return decodeEntities(readAttribute(tag, "content"));
    }
  }

  return "";
}

function readAttribute(tag, name) {
  const match = String(tag || "").match(new RegExp(`\\b${name}\\s*=\\s*([\"'])(.*?)\\1`, "i"));
  return match ? match[2] : "";
}

function cleanText(value) {
  return decodeEntities(String(value || ""))
    .replace(/\s+/g, " ")
    .trim();
}

function decodeEntities(value) {
  return String(value || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function absoluteURL(value, base) {
  const raw = decodeEntities(value).trim();
  if (!raw) {
    return "";
  }
  try {
    return new URL(raw, base).toString();
  } catch (_) {
    return "";
  }
}

function firstHeaderValue(value) {
  return String(value || "")
    .split(",")[0]
    .trim();
}
