import { useEffect, useRef, type ReactNode } from "react";

/**
 * Панель у правого края поверх страницы: меню курса и блокнот. Окно модальное, как открытка:
 * фокус остаётся внутри, Esc и нажатие мимо панели её закрывают.
 */
export function Drawer({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Нажатие началось на затемнении: выделение текста в панели, отпущенное снаружи, панель не закрывает.
  const pressedOutside = useRef(false);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="moin-drawer"
      aria-label={title}
      // Открытка из блокнота — свой dialog внутри панели: React доносит её закрытие и сюда.
      onClose={(e) => e.target === dialog.current && onClose()}
      // Нажатие по затемнению приходит в сам dialog: содержимое панели лежит во внутреннем блоке.
      onPointerDown={(e) => (pressedOutside.current = e.target === dialog.current)}
      onClick={(e) => pressedOutside.current && e.target === dialog.current && dialog.current.close()}
    >
      <div className="moin-drawer-body">
        <div className="moin-drawer-head">
          <div className="kicker">{title}</div>
          <button type="button" className="moin-drawer-close" aria-label="Закрыть" onClick={() => dialog.current?.close()}>
            ✕
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
