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
import { ErrorIcon } from "@/components/FieldError";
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
    <form action={formAction} className="tin-panel flex flex-col gap-5">
      <h3 className="font-display text-xl font-semibold text-holly">
        Adicionar desejo
      </h3>

      <div
        role="radiogroup"
        aria-label="Tipo de desejo"
        className="grid grid-cols-2 gap-1 rounded-xl border-2 border-holly bg-parchment p-1"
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
            className={`min-h-11 rounded-lg text-[0.9375rem] font-semibold transition-colors tin-focus motion-reduce:transition-none ${type === value ? "bg-holly text-snow" : "text-holly-deep hover:bg-biscuit"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <input type="hidden" name="type" value={type} />

      {type === "link" ? (
        <>
          <div>
            <label htmlFor="wish-url" className="tin-field-label">
              Link do produto
            </label>
            <div className="mt-2 flex gap-2.5">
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
                className="tin-field-input"
              />
              <button
                type="button"
                onClick={() => loadPreview(url)}
                disabled={preview.status === "loading" || !url.trim()}
                className={`tin-btn-secondary shrink-0 ${url.trim() ? "" : "disabled:cursor-not-allowed disabled:border-tinsel-ink disabled:bg-biscuit disabled:text-tinsel-ink disabled:shadow-none"}`}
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
            <p role="status" className="text-[0.9375rem] text-holly-deep">
              Carregando a prévia do produto...
            </p>
          )}

          {preview.status === "failed" && (
            <p role="alert" className="tin-alert">
              <ErrorIcon className="mt-0.5 size-5" />
              <span>{preview.message}</span>
            </p>
          )}

          {showLinkDetails && (
            <div className="flex flex-col gap-4 rounded-xl border-2 border-biscuit bg-parchment p-4">
              {previewData?.image && (
                <img
                  src={previewData.image}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="mx-auto max-h-40 rounded-lg bg-snow object-contain"
                />
              )}
              <input type="hidden" name="image" value={previewData?.image ?? ""} />
              <input type="hidden" name="price" value={previewData?.price ?? ""} />
              {previewData?.price && (
                <p className="text-[0.9375rem] font-semibold text-holly tabular-nums">
                  {previewData.price}
                </p>
              )}
              <div>
                <label htmlFor="wish-link-title" className="tin-field-label">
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
                  className="tin-field-input mt-2"
                />
              </div>
            </div>
          )}
        </>
      ) : (
        <div>
          <label htmlFor="wish-text-title" className="tin-field-label">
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
            className="tin-field-input mt-2"
          />
        </div>
      )}

      {(type === "text" || showLinkDetails) && (
        <>
          <div>
            <label htmlFor="wish-note" className="tin-field-label">
              Observação{" "}
              <span className="font-normal text-holly-deep">(opcional)</span>
            </label>
            <textarea
              id="wish-note"
              name="note"
              rows={2}
              maxLength={MAX_WISH_NOTE_LENGTH}
              placeholder="Ex.: tamanho 40, cor cinza"
              className="tin-field-input mt-2"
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
