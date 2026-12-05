"use client";

import { useActionState } from "react";
import {
  updateGroupDetailsAction,
  type AdminFormState,
} from "@/app/admin/[token]/actions";
import { FormMessage } from "@/components/FormMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { MAX_BUDGET_LENGTH, MAX_GROUP_NAME_LENGTH } from "@/lib/validation";

interface AdminGroupFormProps {
  token: string;
  name: string;
  eventDate: string;
  budget: string;
}

const initialState: AdminFormState = { status: "idle" };

export function AdminGroupForm({
  token,
  name,
  eventDate,
  budget,
}: AdminGroupFormProps) {
  const [state, formAction] = useActionState(
    updateGroupDetailsAction.bind(null, token),
    initialState,
  );

  return (
    <form
      action={formAction}
      className="card flex flex-col gap-4"
      aria-labelledby="group-details-title"
    >
      <h2 id="group-details-title" className="text-lg font-semibold text-pine">
        Dados do evento
      </h2>

      <div>
        <label htmlFor="admin-name" className="field-label">
          Nome do evento
        </label>
        <input
          id="admin-name"
          name="name"
          type="text"
          required
          maxLength={MAX_GROUP_NAME_LENGTH}
          defaultValue={name}
          className="field-input mt-2"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="admin-event-date" className="field-label">
            Data <span className="font-normal text-foreground/70">(opcional)</span>
          </label>
          <input
            id="admin-event-date"
            name="eventDate"
            type="date"
            defaultValue={eventDate}
            className="field-input mt-2"
          />
        </div>
        <div>
          <label htmlFor="admin-budget" className="field-label">
            Valor sugerido{" "}
            <span className="font-normal text-foreground/70">(opcional)</span>
          </label>
          <input
            id="admin-budget"
            name="budget"
            type="text"
            maxLength={MAX_BUDGET_LENGTH}
            defaultValue={budget}
            placeholder="Ex.: R$ 100"
            className="field-input mt-2"
          />
        </div>
      </div>

      <FormMessage state={state} />

      <SubmitButton pendingLabel="Salvando...">Salvar alterações</SubmitButton>
    </form>
  );
}
