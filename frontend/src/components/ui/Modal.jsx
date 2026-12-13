import { useEffect } from "react";
import { CloseIcon } from "./Icons";
import styles from "./Modal.module.css";

const Modal = ({ onClose, children, label }) => {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div className={styles.Backdrop} onClick={onClose}>
      <div
        className={`sheet ${styles.Dialog}`}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className={styles.Close} onClick={onClose} aria-label="Close" autoFocus>
          <CloseIcon width={18} height={18} />
        </button>
        {children}
      </div>
    </div>
  );
};

export default Modal;
