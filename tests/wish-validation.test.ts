import { describe, expect, it } from "vitest";
import { wishInputSchema, wishUpdateSchema } from "@/lib/validation";

describe("wishInputSchema", () => {
  it("accepts a link wish with preview data", () => {
    expect(
      wishInputSchema.parse({
        type: "link",
        url: "https://loja.example.com/produto",
        title: " Fone ",
        image: "https://loja.example.com/fone.jpg",
        price: "R$ 199,90",
        note: "",
      }),
    ).toEqual({
      type: "link",
      url: "https://loja.example.com/produto",
      title: "Fone",
      image: "https://loja.example.com/fone.jpg",
      price: "R$ 199,90",
      note: null,
    });
  });

  it("accepts a link wish typed manually when the preview fails", () => {
    const result = wishInputSchema.parse({
      type: "link",
      url: "https://www.amazon.com.br/dp/123",
      title: "Livro 1984",
      image: "",
      price: "",
      note: "",
    });

    expect(result).toMatchObject({ image: null, price: null });
  });

  it("rejects links that are not http or https", () => {
    expect(
      wishInputSchema.safeParse({
        type: "link",
        url: "javascript:alert(1)",
        title: "Item",
        image: "",
        price: "",
        note: "",
      }).success,
    ).toBe(false);
  });

  it("drops images that are not http or https", () => {
    const result = wishInputSchema.parse({
      type: "link",
      url: "https://loja.example.com/produto",
      title: "Item",
      image: "data:image/png;base64,AAAA",
      price: "",
      note: "",
    });

    expect(result).toMatchObject({ image: null });
  });

  it("accepts a text wish with an optional note", () => {
    expect(
      wishInputSchema.parse({
        type: "text",
        title: "Meia de lã",
        note: "Tamanho 40",
      }),
    ).toEqual({ type: "text", title: "Meia de lã", note: "Tamanho 40" });
  });

  it("requires a title", () => {
    expect(
      wishInputSchema.safeParse({ type: "text", title: "  ", note: "" }).success,
    ).toBe(false);
  });

  it("rejects unknown wish types", () => {
    expect(
      wishInputSchema.safeParse({ type: "video", title: "Item", note: "" })
        .success,
    ).toBe(false);
  });
});

describe("wishUpdateSchema", () => {
  it("turns an empty note into null", () => {
    expect(wishUpdateSchema.parse({ title: "Livro", note: " " })).toEqual({
      title: "Livro",
      note: null,
    });
  });
});
