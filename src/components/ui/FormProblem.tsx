export function FormProblem({ children }: { children: string }) {
  return <p role="alert" className="rounded-control bg-high px-3.5 py-2.5 text-[13px] text-high-ink">{children}</p>
}
