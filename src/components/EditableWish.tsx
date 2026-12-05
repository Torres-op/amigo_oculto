"use client";

import { useActionState, useState } from "react";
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
}

const initialState: WishFormState = { status: "idle" };

export function EditableWish({ slug, wish }: EditableWishProps) {
  const [mode, setMode] = useState<"view" | "edit" | "confirm-remove">("view");

  const [updateState, updateAction] = useActionState(
    async (previousState: WishFormState, formData: FormData) => {
      const result = await updateWishAction(
        slug,
        wish.id,
        previousState,
        formData,
      );

      if (result.status === "success") {
        setMode("view");
      }

      return result;
    },
    initialState,
  );

  const [removeState, removeAction] = useActionState(
    () => removeWishAction(slug, wish.id),
    initialState,
  );

  if (mode === "edit") {
    return (
      <form
        action={updateAction}
        className="flex flex-col gap-3 rounded-xl border border-wine/30 bg-white p-4"
      >
        <div>
          <label htmlFor={`title-${wish.id}`} className="field-label">
            Nome do presente
          </label>
          <input
            id={`title-${wish.id}`}
            name="title"
            type="text"
            required
            maxLength={MAX_WISH_TITLE_LENGTH}
            defaultValue={wish.title}
            className="field-input mt-2"
          />
        </div>
        <div>
          <label htmlFor={`note-${wish.id}`} className="field-label">
            Observação{" "}
            <span className="font-normal text-foreground/70">(opcional)</span>
          </label>
          <textarea
            id={`note-${wish.id}`}
            name="note"
            rows={2}
            maxLength={MAX_WISH_NOTE_LENGTH}
            defaultValue={wish.note ?? ""}
            placeholder="Ex.: tamanho M, cor azul"
            className="field-input mt-2"
          />
        </div>
        <FormMessage state={updateState} />
        <div className="flex gap-2">
          <SubmitButton pendingLabel="Salvando..." className="btn-primary flex-1">
            Salvar
          </SubmitButton>
          <button
            type="button"
            onClick={() => setMode("view")}
            className="btn-secondary flex-1"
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
            <form action={removeAction} className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium">Remover este desejo?</span>
              <SubmitButton
                pendingLabel="Removendo..."
                className="inline-flex items-center gap-2 rounded-lg bg-wine px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                Sim, remover
              </SubmitButton>
              <button
                type="button"
                onClick={() => setMode("view")}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-foreground/70 hover:bg-foreground/5"
              >
                Não
              </button>
            </form>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMode("edit")}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-wine hover:bg-wine/5"
              >
                Editar
              </button>
              <button
                type="button"
                onClick={() => setMode("confirm-remove")}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-wine hover:bg-wine/5"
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
