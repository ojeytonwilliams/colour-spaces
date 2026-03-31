import { useEffect, useRef } from "react";
import type { ReactElement } from "react";
import { TOPICS } from "../lib/panel-content.js";

interface InfoPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

const InfoPanel = ({ isOpen, onClose }: InfoPanelProps): ReactElement => {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isOpen) {
      closeBtnRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <aside
      aria-hidden={!isOpen}
      aria-label="Colour theory guide"
      className={isOpen ? "info-panel info-panel--open" : "info-panel"}
      id="info-panel"
    >
      <div className="info-panel__inner">
        <div className="info-panel__header">
          <h2 className="info-panel__title">Colour theory</h2>
          <button
            aria-label="Close colour theory panel"
            className="info-panel__close"
            onClick={onClose}
            ref={closeBtnRef}
            type="button"
          >
            &#x2715;
          </button>
        </div>
        <div className="info-panel__content">
          {TOPICS.map((topic) => (
            <section className="info-panel__topic" key={topic.id}>
              <h3 className="info-panel__topic-heading">{topic.heading}</h3>
              <p className="info-panel__topic-body">{topic.body}</p>
            </section>
          ))}
        </div>
      </div>
    </aside>
  );
};

export { InfoPanel };
export type { InfoPanelProps };
