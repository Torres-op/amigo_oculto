"use client";

import { useActionState, useState } from "react";
import {
  updateGroupDetailsAction,
  type AdminFormState,
} from "@/app/admin/[token]/actions";
import { FormMessage } from "@/components/FormMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { budgetToInputValue, formatBudgetInput } from "@/lib/budget";

interface AdminGroupFormProps {
  token: string;
  budget: string | null;
}

const initialState: AdminFormState = { status: "idle" };

export function AdminGroupForm({ token, budget }: AdminGroupFormProps) {
  const [state, formAction] = useActionState(
    updateGroupDetailsAction.bind(null, token),
    initialState,
  );
  const [value, setValue] = useState(() => budgetToInputValue(budget));

  return (
    <form
      action={formAction}
      className="flex flex-col gap-5 border-t-2 border-biscuit pt-8"
      aria-labelledby="group-details-title"
    >
      <h2
        id="group-details-title"
        className="text-2xl font-semibold text-balance text-holly"
      >
        Valor do presente
      </h2>

      <div className="sm:max-w-xs">
        <label htmlFor="admin-budget" className="tin-field-label">
          Valor sugerido{" "}
          <span className="font-normal text-holly-deep">(opcional)</span>
        </label>
        <input
          id="admin-budget"
          name="budget"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="Ex.: R$ 100,00"
          value={value}
          onChange={(event) => setValue(formatBudgetInput(event.target.value))}
          aria-describedby="admin-budget-hint"
          className="tin-field-input mt-2 tabular-nums"
        />
        <p
          id="admin-budget-hint"
          className="mt-2 text-[0.9375rem] text-pretty text-holly-deep"
        >
          Deixe em branco para não sugerir um valor.
        </p>
      </div>

      <FormMessage state={state} />

      <SubmitButton
        pendingLabel="Salvando..."
        className="tin-btn-secondary w-full sm:w-auto sm:self-start"
      >
        Salvar alterações
      </SubmitButton>
    </form>
  );
}
