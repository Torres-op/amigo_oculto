import { TabletopBackground } from "@/components/TabletopBackground";

function FieldSkeleton({ labelWidth }: { labelWidth: string }) {
  return (
    <div className="flex flex-col gap-2">
      <div className={`h-4 rounded-full bg-biscuit ${labelWidth}`} />
      <div className="h-12 rounded-xl border-2 border-biscuit bg-snow" />
    </div>
  );
}

export default function CreateGroupLoading() {
  return (
    <>
      <TabletopBackground />
      <main className="relative z-10 mx-auto flex w-full max-w-[40rem] flex-1 flex-col px-3 pt-6 pb-10 sm:px-6 sm:pt-10">
        <div role="status" className="tin-card">
          <span className="sr-only">Carregando...</span>
          <div
            aria-hidden="true"
            className="flex animate-pulse flex-col gap-8 motion-reduce:animate-none"
          >
            <div className="h-4 w-32 rounded-full bg-biscuit" />
            <div className="flex flex-col gap-3">
              <div className="h-9 w-72 max-w-full rounded-full bg-biscuit" />
              <div className="h-4 w-full rounded-full bg-biscuit" />
              <div className="h-4 w-2/3 rounded-full bg-biscuit" />
            </div>
            <div className="flex flex-col gap-5">
              <div className="h-7 w-48 rounded-full bg-biscuit" />
              <FieldSkeleton labelWidth="w-36" />
              <div className="grid gap-5 sm:grid-cols-2">
                <FieldSkeleton labelWidth="w-24" />
                <FieldSkeleton labelWidth="w-40" />
              </div>
            </div>
            <div className="flex flex-col gap-5 border-t-2 border-biscuit pt-8">
              <div className="h-7 w-40 rounded-full bg-biscuit" />
              <FieldSkeleton labelWidth="w-44" />
              <div className="h-20 rounded-2xl border-2 border-dashed border-biscuit" />
            </div>
            <div className="h-13 rounded-xl bg-biscuit" />
          </div>
        </div>
      </main>
    </>
  );
}
