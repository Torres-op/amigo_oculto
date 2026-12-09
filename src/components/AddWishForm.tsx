"use client";

import {
  useActionState,
  useEffect,
  useRef,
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

type WishType = "link" | "text";

interface AddWishFormProps {
  slug: string;
  wishCount: number;
  initialType: WishType;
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

const initialState: WishFormState = { status: "idle" };

const FALLBACK_MESSAGE =
  "Não conseguimos carregar a prévia desse link. Digite o nome do presente abaixo e salve mesmo assim.";

const WISH_TYPES = [
  ["text", "Por texto"],
  ["link", "Por link"],
] as const;

function PlusIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      className="size-5 shrink-0"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function AddWishForm({
  slug,
  wishCount,
  initialType,
}: AddWishFormProps) {
  const [type, setType] = useState<WishType>(initialType);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [preview, setPreview] = useState<PreviewStatus>({ status: "idle" });
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState<WishFormState>(initialState);
  const focusRequest = useRef<"heading" | "toggle" | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  const collapsible = wishCount > 0;
  const expanded = open || !collapsible;

  useEffect(() => {
    const request = focusRequest.current;
    focusRequest.current = null;

    if (request === "heading") {
      headingRef.current?.focus();
    } else if (request === "toggle") {
      toggleRef.current?.focus();
    }
  }, [expanded]);

  const [, formAction] = useActionState(
    async (previousState: WishFormState, formData: FormData) => {
      const result = await addWishAction(slug, previousState, formData);

      setFeedback(result);

      if (result.status === "success") {
        setUrl("");
        setTitle("");
        setNote("");
        setPreview({ status: "idle" });
        setOpen(false);
        focusRequest.current = "toggle";
      }

      return result;
    },
    initialState,
  );

  function openForm() {
    setFeedback(initialState);
    setOpen(true);
    focusRequest.current = "heading";
  }

  function closeForm() {
    setFeedback(initialState);
    setOpen(false);
    focusRequest.current = "toggle";
  }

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

  if (!expanded) {
    return (
      <div className="flex flex-col gap-4">
        <FormMessage state={feedback} />
        <button
          ref={toggleRef}
          type="button"
          onClick={openForm}
          className="tin-btn-secondary w-full sm:w-auto sm:self-center"
        >
          <PlusIcon />
          Adicionar desejo
        </button>
      </div>
    );
  }

  return (
    <form action={formAction} className="tin-panel flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-3">
          <h3
            ref={headingRef}
            tabIndex={-1}
            className="font-display text-xl font-semibold text-holly outline-none"
          >
            Adicionar desejo
          </h3>
          {collapsible && (
            <button
              type="button"
              onClick={closeForm}
              className="tin-btn-quiet -mr-3 text-holly-deep"
            >
              Cancelar
            </button>
          )}
        </div>
        {!collapsible && (
          <p className="text-[0.9375rem] leading-normal text-pretty text-holly-deep">
            Quem tirou você vai ver esta lista.
          </p>
        )}
      </div>

      <fieldset className="grid min-w-0 grid-cols-2 gap-1 rounded-xl border-2 border-holly bg-parchment p-1">
        <legend className="sr-only">Tipo de desejo</legend>
        {WISH_TYPES.map(([value, label]) => (
          <label
            key={value}
            className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg text-[0.9375rem] font-semibold text-holly-deep transition-colors select-none hover:bg-biscuit has-checked:bg-holly has-checked:text-snow has-checked:hover:bg-holly has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-holly-deep motion-reduce:transition-none"
          >
            <input
              type="radio"
              name="type"
              value={value}
              checked={type === value}
              onChange={() => setType(value)}
              className="sr-only"
            />
            {label}
          </label>
        ))}
      </fieldset>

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
                className={`tin-btn-secondary shrink-0 ${url.trim() ? "" : "disabled:cursor-not-allowed disabled:border-dashed disabled:shadow-none disabled:hover:bg-snow disabled:active:translate-y-0"}`}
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
                  Nome do presente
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
            Nome do presente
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
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Ex.: tamanho 40, cor cinza"
              className="tin-field-input mt-2"
            />
          </div>

          <FormMessage state={feedback} />

          <SubmitButton pendingLabel="Salvando...">Salvar desejo</SubmitButton>
        </>
      )}

      {type === "link" && !showLinkDetails && (
        <FormMessage state={feedback} />
      )}
    </form>
  );
}
