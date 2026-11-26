import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
export type Command = { label: string; run: () => void; disabled?: boolean };
export function CommandPalette({ actions }: { actions: Command[] }) {
  const dialog = useRef<HTMLDialogElement>(null),
    search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const open = () => {
    setQuery("");
    dialog.current?.showModal();
    search.current?.focus();
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (dialog.current?.open) dialog.current.close();
        else open();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const matches = actions.filter((a) =>
    a.label
      .toLocaleLowerCase("pt-BR")
      .includes(query.toLocaleLowerCase("pt-BR")),
  );
  return (
    <>
      <button
        className="command-trigger"
        onClick={open}
        aria-label="Buscar comandos"
      >
        <Search size={16} />
        <span>Buscar comandos</span>
        <kbd>Ctrl K</kbd>
      </button>
      <dialog
        ref={dialog}
        className="command-dialog"
        aria-label="Comandos do laboratório"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="command-search">
          <Search size={18} />
          <input
            ref={search}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar módulo ou ação…"
            aria-label="Buscar módulo ou ação"
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                dialog.current
                  ?.querySelector<HTMLButtonElement>(
                    ".command-results button:not(:disabled)",
                  )
                  ?.focus();
              }
              if (e.key === "Enter" && matches[0] && !matches[0].disabled) {
                dialog.current?.close();
                matches[0].run();
              }
            }}
          />
          <button
            aria-label="Fechar comandos"
            onClick={() => dialog.current?.close()}
          >
            <X size={18} />
          </button>
        </div>
        <div
          className="command-results"
          onKeyDown={(e) => {
            if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
            e.preventDefault();
            const buttons = Array.from(
              dialog.current!.querySelectorAll<HTMLButtonElement>(
                ".command-results button:not(:disabled)",
              ),
            );
            const i = buttons.indexOf(
              document.activeElement as HTMLButtonElement,
            );
            buttons[
              (i + (e.key === "ArrowDown" ? 1 : -1) + buttons.length) %
                buttons.length
            ]?.focus();
          }}
        >
          {matches.map((a) => (
            <button
              key={a.label}
              disabled={a.disabled}
              onClick={() => {
                dialog.current?.close();
                a.run();
              }}
            >
              {a.label}
              <span>↵</span>
            </button>
          ))}
          {!matches.length && <p>Nenhum comando encontrado.</p>}
        </div>
        <div className="command-footer">
          ↑ ↓ Navegar · Enter Executar · Esc Fechar
        </div>
      </dialog>
    </>
  );
}
