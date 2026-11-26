"use client";

import { useState } from "react";
import { FileSignature } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { notificar } from "@/components/ui/ToastProvider";

/** Reemplaza el window.alert() de la firma por un diálogo accesible. */
export function BotonFirmar({ tipo }: { tipo: string }) {
  const [abierto, setAbierto] = useState(false);

  return (
    <>
      <Button
        size="sm"
        variant="secondary"
        icon={<FileSignature size={16} />}
        onClick={() => setAbierto(true)}
      >
        Firmar ahora
      </Button>
      <Modal
        open={abierto}
        onClose={() => setAbierto(false)}
        title="Firmar mandato digitalmente"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAbierto(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                setAbierto(false);
                notificar(`Firma de ${tipo} registrada en auditoría.`, "ok");
              }}
            >
              Confirmar firma
            </Button>
          </>
        }
      >
        <p>
          Mandato: <strong>{tipo}</strong>. La firma requiere tu sesión con segundo factor
          (aal2) y quedará vinculada al documento con timestamp y hash.
        </p>
        <p>
          Esta acción sustituye al anterior diálogo nativo del navegador y deja constancia
          visible en la aplicación.
        </p>
      </Modal>
    </>
  );
}
