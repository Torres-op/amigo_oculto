import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import http, { type IncomingMessage } from "node:http";
import https from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";
import zlib from "node:zlib";
import ogs from "open-graph-scraper";

export interface LinkPreview {
  title: string | null;
  image: string | null;
  price: string | null;
}

export class PreviewBlockedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PreviewBlockedError";
  }
}

export const PREVIEW_TIMEOUT_MS = 5000;
const MAX_REDIRECTS = 4;
const MAX_HTML_BYTES = 2 * 1024 * 1024;
const MAX_TITLE_LENGTH = 200;
const MAX_URL_LENGTH = 2048;
const ALLOWED_PORTS = new Set(["", "80", "443"]);
const BLOCKED_HOSTNAME_SUFFIXES = [
  ".localhost",
  ".local",
  ".internal",
  ".lan",
  ".home.arpa",
];
const USER_AGENT = "Mozilla/5.0 (compatible; AmigoSecretoPreview/1.0; link preview)";
const EMPTY_PREVIEW: LinkPreview = { title: null, image: null, price: null };

const blockedAddresses = new BlockList();

for (const [network, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const) {
  blockedAddresses.addSubnet(network, prefix, "ipv4");
}

for (const [network, prefix] of [
  ["::", 128],
  ["::1", 128],
  ["64:ff9b::", 96],
  ["64:ff9b:1::", 48],
  ["100::", 64],
  ["2001::", 23],
  ["2001:db8::", 32],
  ["2002::", 16],
  ["fc00::", 7],
  ["fe80::", 10],
  ["fec0::", 10],
  ["ff00::", 8],
] as const) {
  blockedAddresses.addSubnet(network, prefix, "ipv6");
}

function embeddedIpv4(address: string): string | null {
  const dotted = address.match(/^(?:0*:)*:?ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i);

  if (dotted) {
    return dotted[1];
  }

  const hex = address.match(/^(?:0*:)*:?ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i);

  if (hex) {
    const high = parseInt(hex[1], 16);
    const low = parseInt(hex[2], 16);

    return [high >> 8, high & 255, low >> 8, low & 255].join(".");
  }

  return null;
}

export function isPublicAddress(address: string): boolean {
  const version = isIP(address);

  if (version === 4) {
    return !blockedAddresses.check(address, "ipv4");
  }

  if (version === 6) {
    const ipv4 = embeddedIpv4(address);

    if (ipv4) {
      return isPublicAddress(ipv4);
    }

    return !blockedAddresses.check(address, "ipv6");
  }

  return false;
}

export function parsePreviewUrl(rawUrl: string): URL {
  if (rawUrl.length > MAX_URL_LENGTH) {
    throw new PreviewBlockedError("URL too long");
  }

  let url: URL;

  try {
    url = new URL(rawUrl.trim());
  } catch {
    throw new PreviewBlockedError("Invalid URL");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new PreviewBlockedError("Only http and https URLs are allowed");
  }

  if (url.username || url.password) {
    throw new PreviewBlockedError("URLs with credentials are not allowed");
  }

  if (!ALLOWED_PORTS.has(url.port)) {
    throw new PreviewBlockedError("Port not allowed");
  }

  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");

  if (
    hostname === "localhost" ||
    BLOCKED_HOSTNAME_SUFFIXES.some((suffix) => hostname.endsWith(suffix)) ||
    (!hostname.includes(".") && isIP(hostname) === 0)
  ) {
    throw new PreviewBlockedError("Host not allowed");
  }

  if (isIP(hostname) !== 0 && !isPublicAddress(hostname)) {
    throw new PreviewBlockedError("Private address not allowed");
  }

  return url;
}

const safeLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) {
      callback(error, "", 4);
      return;
    }

    const list = (addresses as LookupAddress[]).filter((entry) =>
      isPublicAddress(entry.address),
    );

    const resolved = addresses as LookupAddress[];

    if (list.length === 0 || list.length !== resolved.length) {
      callback(
        new PreviewBlockedError("Host resolves to a private address"),
        "",
        4,
      );
      return;
    }

    if (options.all) {
      callback(null, list);
      return;
    }

    callback(null, list[0].address, list[0].family);
  });
};

function decompress(response: IncomingMessage): NodeJS.ReadableStream {
  const encoding = (response.headers["content-encoding"] ?? "").toLowerCase();

  if (encoding === "gzip" || encoding === "x-gzip") {
    return response.pipe(zlib.createGunzip());
  }

  if (encoding === "deflate") {
    return response.pipe(zlib.createInflate());
  }

  if (encoding === "br") {
    return response.pipe(zlib.createBrotliDecompress());
  }

  return response;
}

function charsetFrom(contentType: string | undefined, head: string): string {
  const fromHeader = contentType?.match(/charset=["']?([\w-]+)/i)?.[1];
  const fromMeta = head.match(/<meta[^>]+charset=["']?([\w-]+)/i)?.[1];
  const charset = (fromHeader ?? fromMeta ?? "utf-8").toLowerCase();

  try {
    new TextDecoder(charset);
    return charset;
  } catch {
    return "utf-8";
  }
}

interface FetchedPage {
  html: string;
  finalUrl: URL;
  redirectedToOtherPage: boolean;
}

function requestOnce(
  url: URL,
  signal: AbortSignal,
): Promise<{ response: IncomingMessage; url: URL }> {
  const client = url.protocol === "https:" ? https : http;

  return new Promise((resolve, reject) => {
    const request = client.get(
      url,
      {
        lookup: safeLookup,
        signal,
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
          "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.6",
          "Accept-Encoding": "gzip, deflate, br",
        },
      },
      (response) => resolve({ response, url }),
    );

    request.on("error", reject);
  });
}

function readBody(response: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    const stream = decompress(response);

    stream.on("data", (chunk: Buffer) => {
      size += chunk.length;

      if (size > MAX_HTML_BYTES) {
        response.destroy();
        resolve(Buffer.concat(chunks));
        return;
      }

      chunks.push(chunk);
    });
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);
  });
}

export async function fetchHtml(
  rawUrl: string,
  timeoutMs: number = PREVIEW_TIMEOUT_MS,
): Promise<FetchedPage> {
  const signal = AbortSignal.timeout(timeoutMs);
  const requestedUrl = parsePreviewUrl(rawUrl);
  let url = requestedUrl;

  for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects++) {
    const { response } = await requestOnce(url, signal);
    const status = response.statusCode ?? 0;

    if (status >= 300 && status < 400 && response.headers.location) {
      response.resume();
      url = parsePreviewUrl(new URL(response.headers.location, url).toString());
      continue;
    }

    if (status < 200 || status >= 300) {
      response.resume();
      throw new Error(`Unexpected status ${status}`);
    }

    const contentType = response.headers["content-type"];

    if (contentType && !/html|xml/i.test(contentType)) {
      response.resume();
      throw new Error(`Unexpected content type ${contentType}`);
    }

    const body = await readBody(response);
    const head = body.subarray(0, 4096).toString("latin1");
    const html = new TextDecoder(charsetFrom(contentType, head)).decode(body);

    return {
      html,
      finalUrl: url,
      redirectedToOtherPage:
        url.hostname.replace(/^www\./, "") !==
          requestedUrl.hostname.replace(/^www\./, "") ||
        url.pathname.replace(/\/+$/, "") !==
          requestedUrl.pathname.replace(/\/+$/, ""),
    };
  }

  throw new Error("Too many redirects");
}

function cleanText(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const cleaned = value.replace(/\s+/g, " ").trim();

  return cleaned ? cleaned.slice(0, maxLength) : null;
}

function absoluteHttpUrl(value: unknown, base: URL): string | null {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  try {
    const url = new URL(value.trim(), base);

    return (url.protocol === "http:" || url.protocol === "https:") &&
      url.toString().length <= MAX_URL_LENGTH
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

export function formatPrice(
  amount: unknown,
  currency: unknown = "BRL",
): string | null {
  const raw = typeof amount === "number" ? String(amount) : amount;

  if (typeof raw !== "string" || !raw.trim()) {
    return null;
  }

  let normalized = raw.trim().replace(/[^\d.,]/g, "");

  const usesDecimalComma =
    normalized.includes(",") &&
    normalized.lastIndexOf(",") > normalized.lastIndexOf(".");

  if (usesDecimalComma) {
    normalized = normalized.replace(/\./g, "").replace(",", ".");
  } else {
    normalized = normalized.replace(/,/g, "");
  }

  const value = Number(normalized);

  if (!Number.isFinite(value) || value <= 0) {
    return null;
  }

  const currencyCode =
    typeof currency === "string" && /^[A-Z]{3}$/i.test(currency.trim())
      ? currency.trim().toUpperCase()
      : "BRL";

  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: currencyCode,
  })
    .format(value)
    .replace(/\s/g, " ");
}

function tagValue(
  html: string,
  attribute: string,
  value: string,
): string | null {
  const tag = html.match(
    new RegExp(`<(?:meta|link)[^>]+${attribute}=["']${value}["'][^>]*>`, "i"),
  )?.[0];

  return tag?.match(/(?:content|href)=["']([^"']+)["']/i)?.[1] ?? null;
}

function priceFromJsonLd(nodes: unknown): string | null {
  const queue: unknown[] = Array.isArray(nodes) ? [...nodes] : [nodes];
  let visited = 0;

  while (queue.length > 0 && visited < 200) {
    const node = queue.shift();
    visited++;

    if (!node || typeof node !== "object") {
      continue;
    }

    if (Array.isArray(node)) {
      queue.push(...node);
      continue;
    }

    const record = node as Record<string, unknown>;
    const price = record.price ?? record.lowPrice;

    const isOffer =
      record["@type"] === "Offer" ||
      record["@type"] === "AggregateOffer" ||
      Boolean(record.priceCurrency);

    if (price !== undefined && isOffer) {
      const formatted = formatPrice(price, record.priceCurrency);

      if (formatted) {
        return formatted;
      }
    }

    queue.push(
      ...Object.values(record).filter((value) => typeof value === "object"),
    );
  }

  return null;
}

export async function extractPreview(
  html: string,
  pageUrl: URL,
): Promise<LinkPreview> {
  const { result } = await ogs({
    html,
    onlyGetOpenGraphInfo: ["image"],
    customMetaTags: [
      {
        multiple: false,
        property: "product:price:amount",
        fieldName: "productPriceAmount",
      },
      {
        multiple: false,
        property: "product:price:currency",
        fieldName: "productPriceCurrency",
      },
      {
        multiple: false,
        property: "og:price:amount",
        fieldName: "ogPriceAmountTag",
      },
    ],
  });
  const custom = ((result as { customMetaTags?: Record<string, unknown> })
    .customMetaTags ?? {}) as Record<string, unknown>;
  const htmlTitle = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1];

  const title =
    cleanText(result.ogTitle, MAX_TITLE_LENGTH) ??
    cleanText(result.twitterTitle, MAX_TITLE_LENGTH) ??
    cleanText(result.dcTitle, MAX_TITLE_LENGTH) ??
    cleanText(htmlTitle, MAX_TITLE_LENGTH);
  const image =
    absoluteHttpUrl(result.ogImage?.[0]?.url, pageUrl) ??
    absoluteHttpUrl(result.twitterImage?.[0]?.url, pageUrl) ??
    absoluteHttpUrl(tagValue(html, "rel", "image_src"), pageUrl) ??
    absoluteHttpUrl(tagValue(html, "itemprop", "image"), pageUrl);
  const price =
    formatPrice(custom.productPriceAmount, custom.productPriceCurrency) ??
    formatPrice(
      result.ogPriceAmount ?? custom.ogPriceAmountTag,
      result.ogPriceCurrency,
    ) ??
    priceFromJsonLd(result.jsonLD) ??
    formatPrice(
      tagValue(html, "itemprop", "price"),
      tagValue(html, "itemprop", "priceCurrency"),
    );

  return { title, image, price };
}

function hasOpenGraphTitle(html: string): boolean {
  return /<meta[^>]+property=["']og:title["']/i.test(html);
}

export async function getLinkPreview(rawUrl: string): Promise<LinkPreview> {
  try {
    const { html, finalUrl, redirectedToOtherPage } = await fetchHtml(rawUrl);
    const preview = await extractPreview(html, finalUrl);

    if (redirectedToOtherPage && !hasOpenGraphTitle(html)) {
      return EMPTY_PREVIEW;
    }

    return preview;
  } catch (error) {
    if (error instanceof PreviewBlockedError) {
      throw error;
    }

    return EMPTY_PREVIEW;
  }
}
