"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import {
  removeWishAction,
  updateWishAction,
  type WishFormState,
} from "@/app/g/[slug]/minha-area/actions";
import { FormMessage } from "@/components/FormMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { WishCard } from "@/components/WishCard";
import {
  MAX_WISH_NOTE_LENGTH,
  MAX_WISH_TITLE_LENGTH,
} from "@/lib/validation";
import type { WishView } from "@/lib/wishes";

interface EditableWishProps {
  slug: string;
  wish: WishView;
  listHeadingId: string;
}

type Mode = "view" | "edit" | "confirm-remove";
type FocusTarget = "title" | "confirm" | "edit" | "remove";

const initialState: WishFormState = { status: "idle" };

export function EditableWish({ slug, wish, listHeadingId }: EditableWishProps) {
  const [mode, setMode] = useState<Mode>("view");
  const [title, setTitle] = useState(wish.title);
  const [note, setNote] = useState(wish.note ?? "");
  const focusRequest = useRef<FocusTarget | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const confirmFormRef = useRef<HTMLFormElement>(null);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const removeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const request = focusRequest.current;
    focusRequest.current = null;

    if (request === "title") {
      titleRef.current?.focus();
    } else if (request === "confirm") {
      confirmFormRef.current
        ?.querySelector<HTMLButtonElement>('button[type="submit"]')
        ?.focus();
    } else if (request === "edit") {
      editButtonRef.current?.focus();
    } else if (request === "remove") {
      removeButtonRef.current?.focus();
    }
  }, [mode]);

  function changeMode(next: Mode, focusTarget: FocusTarget) {
    focusRequest.current = focusTarget;
    setMode(next);
  }

  const [updateState, updateAction] = useActionState(
    async (previousState: WishFormState, formData: FormData) => {
      const result = await updateWishAction(
        slug,
        wish.id,
        previousState,
        formData,
      );

      if (result.status === "success") {
        changeMode("view", "edit");
      }

      return result;
    },
    initialState,
  );

  const [removeState, removeAction] = useActionState(async () => {
    const result = await removeWishAction(slug, wish.id);

    if (result.status === "success") {
      document.getElementById(listHeadingId)?.focus();
    }

    return result;
  }, initialState);

  function startEditing() {
    setTitle(wish.title);
    setNote(wish.note ?? "");
    changeMode("edit", "title");
  }

  if (mode === "edit") {
    return (
      <form action={updateAction} className="flex flex-col gap-4">
        <div>
          <label htmlFor={`title-${wish.id}`} className="tin-field-label">
            Nome do presente
          </label>
          <input
            ref={titleRef}
            id={`title-${wish.id}`}
            name="title"
            type="text"
            required
            maxLength={MAX_WISH_TITLE_LENGTH}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="tin-field-input mt-2"
          />
        </div>
        <div>
          <label htmlFor={`note-${wish.id}`} className="tin-field-label">
            Observação{" "}
            <span className="font-normal text-holly-deep">(opcional)</span>
          </label>
          <textarea
            id={`note-${wish.id}`}
            name="note"
            rows={2}
            maxLength={MAX_WISH_NOTE_LENGTH}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Ex.: tamanho M, cor azul"
            className="tin-field-input mt-2"
          />
        </div>
        <FormMessage state={updateState} />
        <div className="flex gap-3">
          <SubmitButton
            pendingLabel="Salvando..."
            className="tin-btn-primary flex-1"
          >
            Salvar
          </SubmitButton>
          <button
            type="button"
            onClick={() => changeMode("view", "edit")}
            className="tin-btn-secondary flex-1"
          >
            Cancelar
          </button>
        </div>
      </form>
    );
  }

  return (
    <WishCard
      wish={wish}
      actions={
        <div className="mt-2 flex flex-col gap-2">
          {mode === "confirm-remove" ? (
            <form
              ref={confirmFormRef}
              action={removeAction}
              className="flex flex-wrap items-center gap-x-2 gap-y-3"
            >
              <span className="w-full text-[0.9375rem] font-semibold text-ink sm:w-auto">
                Remover este desejo?
              </span>
              <SubmitButton
                pendingLabel="Removendo..."
                className="tin-btn min-h-11 bg-berry px-4 text-[0.9375rem] text-snow shadow-step-berry hover:bg-berry-deep active:shadow-none disabled:translate-y-1 disabled:bg-berry-deep disabled:shadow-none"
              >
                Sim, remover
              </SubmitButton>
              <button
                type="button"
                onClick={() => changeMode("view", "remove")}
                className="tin-btn-quiet text-holly-deep"
              >
                Não
              </button>
            </form>
          ) : (
            <div className="-ml-3 flex gap-1">
              <button
                ref={editButtonRef}
                type="button"
                onClick={startEditing}
                className="tin-btn-quiet text-holly-deep"
              >
                Editar
              </button>
              <button
                ref={removeButtonRef}
                type="button"
                onClick={() => changeMode("confirm-remove", "confirm")}
                className="tin-btn-quiet text-berry"
              >
                Remover
              </button>
            </div>
          )}
          <FormMessage state={removeState} />
        </div>
      }
    />
  );
}
