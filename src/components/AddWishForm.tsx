"use client";

import {
  useActionState,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";
import {
  addWishAction,
  type WishFormState,
} from "@/app/g/[slug]/minha-area/actions";
import { FormMessage } from "@/components/FormMessage";
import { SubmitButton } from "@/components/SubmitButton";
import {
  MAX_URL_LENGTH,
  MAX_WISH_NOTE_LENGTH,
  MAX_WISH_TITLE_LENGTH,
  isHttpUrl,
} from "@/lib/validation";
import { Spinner } from "@/components/Spinner";

interface AddWishFormProps {
  slug: string;
}

interface PreviewData {
  title: string | null;
  image: string | null;
  price: string | null;
}

type PreviewStatus =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; preview: PreviewData; url: string }
  | { status: "failed"; url: string; message: string };

type WishType = "link" | "text";

const initialState: WishFormState = { status: "idle" };

const FALLBACK_MESSAGE =
  "Não conseguimos carregar a prévia desse link. Digite o nome do produto abaixo e salve mesmo assim.";

export function AddWishForm({ slug }: AddWishFormProps) {
  const [type, setType] = useState<WishType>("link");
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [preview, setPreview] = useState<PreviewStatus>({ status: "idle" });

  const [state, formAction] = useActionState(
    async (previousState: WishFormState, formData: FormData) => {
      const result = await addWishAction(slug, previousState, formData);

      if (result.status === "success") {
        setUrl("");
        setTitle("");
        setPreview({ status: "idle" });
      }

      return result;
    },
    initialState,
  );

  async function loadPreview(rawUrl: string) {
    const targetUrl = rawUrl.trim();

    if (!isHttpUrl(targetUrl)) {
      setPreview({
        status: "failed",
        url: targetUrl,
        message: "Cole um link completo, começando com http:// ou https://.",
      });
      return;
    }

    setPreview({ status: "loading" });

    try {
      const response = await fetch("/api/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: targetUrl, slug }),
      });
      const data = (await response.json()) as PreviewData & { error?: string };

      if (!response.ok || !data.title) {
        setPreview({
          status: "failed",
          url: targetUrl,
          message: data.error ?? FALLBACK_MESSAGE,
        });
        setTitle("");
        return;
      }

      setPreview({ status: "ready", preview: data, url: targetUrl });
      setTitle(data.title);
    } catch {
      setPreview({ status: "failed", url: targetUrl, message: FALLBACK_MESSAGE });
      setTitle("");
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData("text").trim();

    if (pasted) {
      event.preventDefault();
      setUrl(pasted);
      void loadPreview(pasted);
    }
  }

  function handleUrlKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      void loadPreview(url);
    }
  }

  function handleUrlChange(value: string) {
    setUrl(value);

    if (preview.status === "ready" || preview.status === "failed") {
      setPreview({ status: "idle" });
    }
  }

  const previewData = preview.status === "ready" ? preview.preview : null;
  const showLinkDetails =
    preview.status === "ready" ||
    (preview.status === "failed" && isHttpUrl(preview.url));

  return (
    <form action={formAction} className="card flex flex-col gap-4">
      <h3 className="text-base font-semibold text-pine">Adicionar desejo</h3>

      <div
        role="radiogroup"
        aria-label="Tipo de desejo"
        className="grid grid-cols-2 gap-2 rounded-xl bg-background p-1"
      >
        {(
          [
            ["link", "Por link"],
            ["text", "Por texto"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={type === value}
            onClick={() => setType(value)}
            className={`min-h-11 rounded-lg text-sm font-semibold transition-colors ${type === value ? "bg-white text-wine shadow-sm" : "text-foreground/70 hover:text-foreground"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <input type="hidden" name="type" value={type} />

      {type === "link" ? (
        <>
          <div>
            <label htmlFor="wish-url" className="field-label">
              Link do produto
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id="wish-url"
                name="url"
                type="url"
                inputMode="url"
                maxLength={MAX_URL_LENGTH}
                placeholder="https://..."
                value={url}
                onChange={(event) => handleUrlChange(event.target.value)}
                onPaste={handlePaste}
                onKeyDown={handleUrlKeyDown}
                className="field-input"
              />
              <button
                type="button"
                onClick={() => loadPreview(url)}
                disabled={preview.status === "loading" || !url.trim()}
                className="btn-secondary shrink-0"
              >
                {preview.status === "loading" ? (
                  <>
                    <Spinner />
                    <span className="sr-only sm:not-sr-only">Buscando...</span>
                  </>
                ) : (
                  "Buscar"
                )}
              </button>
            </div>
          </div>

          {preview.status === "loading" && (
            <p role="status" className="text-sm text-foreground/70">
              Carregando a prévia do produto...
            </p>
          )}

          {preview.status === "failed" && (
            <p role="alert" className="text-sm font-medium text-wine">
              {preview.message}
            </p>
          )}

          {showLinkDetails && (
            <div className="flex flex-col gap-4 rounded-xl border border-foreground/10 bg-background p-4">
              {previewData?.image && (
                <img
                  src={previewData.image}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="mx-auto max-h-40 rounded-lg object-contain"
                />
              )}
              <input type="hidden" name="image" value={previewData?.image ?? ""} />
              <input type="hidden" name="price" value={previewData?.price ?? ""} />
              {previewData?.price && (
                <p className="text-sm font-semibold text-pine">
                  {previewData.price}
                </p>
              )}
              <div>
                <label htmlFor="wish-link-title" className="field-label">
                  Nome do produto
                </label>
                <input
                  id="wish-link-title"
                  name="title"
                  type="text"
                  required
                  maxLength={MAX_WISH_TITLE_LENGTH}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Ex.: Fone de ouvido sem fio"
                  className="field-input mt-2"
                />
              </div>
            </div>
          )}
        </>
      ) : (
        <div>
          <label htmlFor="wish-text-title" className="field-label">
            O que você gostaria de ganhar?
          </label>
          <input
            id="wish-text-title"
            name="title"
            type="text"
            required
            maxLength={MAX_WISH_TITLE_LENGTH}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Ex.: Meia de lã"
            className="field-input mt-2"
          />
        </div>
      )}

      {(type === "text" || showLinkDetails) && (
        <>
          <div>
            <label htmlFor="wish-note" className="field-label">
              Observação{" "}
              <span className="font-normal text-foreground/70">(opcional)</span>
            </label>
            <textarea
              id="wish-note"
              name="note"
              rows={2}
              maxLength={MAX_WISH_NOTE_LENGTH}
              placeholder="Ex.: tamanho 40, cor cinza"
              className="field-input mt-2"
            />
          </div>

          <FormMessage state={state} />

          <SubmitButton pendingLabel="Salvando...">Salvar desejo</SubmitButton>
        </>
      )}

      {type === "link" && !showLinkDetails && <FormMessage state={state} />}
    </form>
  );
}
