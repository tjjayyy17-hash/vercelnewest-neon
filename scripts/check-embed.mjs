const DEFAULT_BASE = "http://localhost:3000";
const DEFAULT_CONTRACT = "hf34pZHnV4entu9bdp4pFEmeKpivEUeSUhASgWopump";

const base = (process.argv[2] || DEFAULT_BASE).replace(/\/+$/, "");
const contractId = process.argv[3] || DEFAULT_CONTRACT;
const voteURL = `${base}/vote/${encodeURIComponent(contractId)}`;

const response = await fetch(voteURL, {
  headers: {
    "user-agent": "Twitterbot/1.0",
    accept: "text/html"
  }
});

const html = await response.text();
if (!response.ok) {
  fail(`Vote URL returned HTTP ${response.status}`);
}

const required = [
  "twitter:card",
  "twitter:image",
  "twitter:title",
  "og:image",
  "og:title",
  "og:url"
];

for (const key of required) {
  if (!new RegExp(`<meta\\b[^>]*(?:property|name)=["']${escapeRegExp(key)}["'][^>]*>`, "i").test(html)) {
    fail(`Missing ${key} meta tag`);
  }
}

const imageURL = readMetaContent(html, "twitter:image") || readMetaContent(html, "og:image");
if (!imageURL) {
  fail("Could not read social image URL");
}

const imageResponse = await fetch(decodeEntities(imageURL), {
  headers: {
    accept: "image/png,image/*"
  }
});

if (!imageResponse.ok) {
  fail(`Image URL returned HTTP ${imageResponse.status}: ${imageURL}`);
}

const contentType = imageResponse.headers.get("content-type") || "";
if (!contentType.toLowerCase().includes("image/png")) {
  fail(`Image URL did not return PNG. content-type=${contentType}`);
}

console.log("Embed check passed");
console.log(`Vote URL: ${voteURL}`);
console.log(`Image URL: ${decodeEntities(imageURL)}`);

function readMetaContent(html, key) {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  for (const tag of tags) {
    const metaKey = readAttribute(tag, "property") || readAttribute(tag, "name");
    if (metaKey.toLowerCase() === key.toLowerCase()) {
      return readAttribute(tag, "content");
    }
  }
  return "";
}

function readAttribute(tag, name) {
  const match = tag.match(new RegExp(`\\b${name}\\s*=\\s*([\"'])(.*?)\\1`, "i"));
  return match ? match[2] : "";
}

function decodeEntities(value) {
  return String(value || "").replace(/&amp;/g, "&");
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function fail(message) {
  console.error(`Embed check failed: ${message}`);
  process.exit(1);
}
