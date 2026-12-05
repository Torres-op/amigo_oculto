import { describe, expect, it } from "vitest";
import {
  PreviewBlockedError,
  extractPreview,
  fetchHtml,
  formatPrice,
  isPublicAddress,
  parsePreviewUrl,
} from "@/lib/preview";

describe("isPublicAddress", () => {
  it.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.16.0.10",
    "192.168.0.1",
    "169.254.169.254",
    "100.64.0.1",
    "0.0.0.0",
    "224.0.0.1",
    "::1",
    "::",
    "fc00::1",
    "fd12:3456::1",
    "fe80::1",
    "::ffff:127.0.0.1",
    "::ffff:7f00:1",
    "::ffff:a9fe:a9fe",
  ])("blocks %s", (address) => {
    expect(isPublicAddress(address)).toBe(false);
  });

  it.each(["8.8.8.8", "142.250.79.46", "2606:4700:4700::1111"])(
    "allows %s",
    (address) => {
      expect(isPublicAddress(address)).toBe(true);
    },
  );

  it("rejects values that are not IP addresses", () => {
    expect(isPublicAddress("example.com")).toBe(false);
  });
});

describe("parsePreviewUrl", () => {
  it("accepts public http and https URLs", () => {
    expect(parsePreviewUrl("https://www.mercadolivre.com.br/produto").hostname).toBe(
      "www.mercadolivre.com.br",
    );
    expect(parsePreviewUrl("http://example.com/a").protocol).toBe("http:");
  });

  it.each([
    "ftp://example.com/file",
    "file:///etc/passwd",
    "javascript:alert(1)",
    "http://localhost/admin",
    "http://app.localhost/",
    "http://printer.local/",
    "http://intranet/",
    "http://127.0.0.1/",
    "http://10.0.0.1/",
    "http://[::1]/",
    "http://169.254.169.254/latest/meta-data",
    "http://user:pass@example.com/",
    "http://example.com:8080/",
    "não é uma url",
  ])("blocks %s", (url) => {
    expect(() => parsePreviewUrl(url)).toThrow(PreviewBlockedError);
  });
});

describe("fetchHtml", () => {
  it("refuses to connect to private addresses", async () => {
    await expect(fetchHtml("http://127.0.0.1/")).rejects.toThrow(
      PreviewBlockedError,
    );
  });
});

describe("formatPrice", () => {
  it("formats prices in Brazilian reais", () => {
    expect(formatPrice("199.90")).toBe("R$ 199,90");
    expect(formatPrice("1.299,90", "BRL")).toBe("R$ 1.299,90");
    expect(formatPrice(49)).toBe("R$ 49,00");
  });

  it("keeps other currencies", () => {
    expect(formatPrice("10.5", "USD")).toBe("US$ 10,50");
  });

  it("ignores invalid values", () => {
    expect(formatPrice("")).toBeNull();
    expect(formatPrice("grátis")).toBeNull();
    expect(formatPrice(undefined)).toBeNull();
  });
});

describe("extractPreview", () => {
  const pageUrl = new URL("https://loja.example.com/produto/123");

  it("reads Open Graph title, image and product price", async () => {
    const html = `<!DOCTYPE html><html><head>
      <title>Título da página</title>
      <meta property="og:title" content="  Fone de Ouvido   Bluetooth " />
      <meta property="og:image" content="/imagens/fone.jpg" />
      <meta property="product:price:amount" content="199.90" />
      <meta property="product:price:currency" content="BRL" />
    </head><body></body></html>`;

    expect(await extractPreview(html, pageUrl)).toEqual({
      title: "Fone de Ouvido Bluetooth",
      image: "https://loja.example.com/imagens/fone.jpg",
      price: "R$ 199,90",
    });
  });

  it("reads the price from JSON-LD offers", async () => {
    const html = `<html><head>
      <meta property="og:title" content="Livro" />
      <script type="application/ld+json">
        {"@context":"https://schema.org","@type":"Product","name":"Livro",
         "offers":{"@type":"Offer","price":"59.90","priceCurrency":"BRL"}}
      </script>
    </head><body></body></html>`;

    expect((await extractPreview(html, pageUrl)).price).toBe("R$ 59,90");
  });

  it("falls back to the page title and ignores random images", async () => {
    const html = `<html><head><title>Meia de lã</title></head>
      <body><img src="/sprite.png" /></body></html>`;

    expect(await extractPreview(html, pageUrl)).toEqual({
      title: "Meia de lã",
      image: null,
      price: null,
    });
  });

  it("drops images that are not http or https", async () => {
    const html = `<html><head>
      <meta property="og:title" content="Item" />
      <meta property="og:image" content="javascript:alert(1)" />
    </head></html>`;

    expect((await extractPreview(html, pageUrl)).image).toBeNull();
  });
});
