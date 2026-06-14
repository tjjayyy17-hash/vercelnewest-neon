import { readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  cleanContractId,
  fetchVoteMeta,
  publicOGImageURL,
  publicVoteURL,
  siteOriginFromHeaders
} from "../../lib/moonshot";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const TEMPLATE_PATH = join(process.cwd(), "public", "mbmp-moonshot-solana-generic.html");
let templateHTMLPromise;

export async function GET(request, context) {
  const params = await context.params;
  const contractId = cleanContractId(params?.contract_id);

  if (!contractId) {
    return new Response("Invalid contract id.", { status: 400 });
  }

  const origin = siteOriginFromHeaders(request.headers);
  const meta = await fetchVoteMeta(contractId);
  const html = await genericHTML();
  const output = injectHeadTags(html, buildSocialMetaTags({ origin, contractId, meta }));

  return new Response(output, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, s-maxage=60, stale-while-revalidate=600"
    }
  });
}

async function genericHTML() {
  if (!templateHTMLPromise) {
    templateHTMLPromise = readFile(TEMPLATE_PATH, "utf8");
  }
  return templateHTMLPromise;
}

function buildSocialMetaTags({ origin, contractId, meta }) {
  const title = meta.title || "Moonshot Listing Vote";
  const description = meta.description || "Vote for your token to get listed on Moonshot.";
  const voteURL = publicVoteURL(origin, contractId);
  const imageURL = publicOGImageURL(origin, contractId);

  return [
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${escapeAttribute(title)}">`,
    `<meta property="og:description" content="${escapeAttribute(description)}">`,
    `<meta property="og:url" content="${escapeAttribute(voteURL)}">`,
    `<meta property="og:site_name" content="Moonshot">`,
    `<meta property="og:image:type" content="image/png">`,
    `<meta property="og:image" content="${escapeAttribute(imageURL)}">`,
    `<meta property="og:image:secure_url" content="${escapeAttribute(imageURL)}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${escapeAttribute(title)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeAttribute(title)}">`,
    `<meta name="twitter:description" content="${escapeAttribute(description)}">`,
    `<meta name="twitter:url" content="${escapeAttribute(voteURL)}">`,
    `<meta name="twitter:domain" content="${escapeAttribute(new URL(origin).host)}">`,
    `<meta name="twitter:image" content="${escapeAttribute(imageURL)}">`,
    `<meta name="twitter:image:alt" content="${escapeAttribute(title)}">`
  ].join("\n  ");
}

function injectHeadTags(html, tags) {
  if (!tags || !/<head\b[^>]*>/i.test(html)) {
    return html;
  }

  const headMatch = html.match(/<head\b[^>]*>[\s\S]*?<\/head>/i);
  if (!headMatch) {
    return html;
  }

  const originalHead = headMatch[0];
  let head = originalHead;
  for (const match of tags.matchAll(/\b(?:property|name)=["']([^"']+)["']/gi)) {
    const attr = escapeRegExp(match[1]);
    head = head.replace(new RegExp(`<meta\\s+[^>]*(?:property|name)=["']${attr}["'][^>]*>\\n?\\s*`, "gi"), "");
  }

  const updatedHead = head.replace(/<head([^>]*)>/i, `<head$1>\n  ${tags}`);
  return html.slice(0, headMatch.index) + updatedHead + html.slice(headMatch.index + originalHead.length);
}

function escapeAttribute(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
