import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentParticipant } from "@/lib/participants";
import { PreviewBlockedError, getLinkPreview } from "@/lib/preview";

const previewRequestSchema = z.object({
  url: z.string().trim().min(1).max(2048),
  slug: z.string().trim().regex(/^[a-z0-9-]{1,80}$/),
});

const EMPTY_PREVIEW = { title: null, image: null, price: null };

export async function POST(request: NextRequest) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = previewRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { ...EMPTY_PREVIEW, error: "Envie um link válido." },
      { status: 400 },
    );
  }

  const current = await getCurrentParticipant(parsed.data.slug);

  if (!current) {
    return NextResponse.json(
      { ...EMPTY_PREVIEW, error: "Sua sessão expirou. Entre de novo." },
      { status: 401 },
    );
  }

  try {
    const preview = await getLinkPreview(parsed.data.url);

    return NextResponse.json(preview, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof PreviewBlockedError) {
      return NextResponse.json(
        {
          ...EMPTY_PREVIEW,
          error:
            "Esse link não é permitido. Use um link http ou https de uma loja.",
        },
        { status: 400 },
      );
    }

    console.error("Failed to build link preview", error);

    return NextResponse.json(EMPTY_PREVIEW, {
      headers: { "Cache-Control": "no-store" },
    });
  }
}
