// PopInputEditarCliente.jsx
import React, { useState, useEffect } from "react";
import { Popover, Input, Button } from "antd";
import { EditOutlined } from "@ant-design/icons";

const PopInputEditarCliente = ({
  nombrePila = "",
  apPaterno = "",
  apMaterno = "",
  onActualizar,
  cargando = false,
}) => {
  const [visible, setVisible] = useState(false);
  const [form, setForm] = useState({ nombrePila, apPaterno, apMaterno });
  const [error, setError] = useState("");

  // Al abrir el popover, sincronizamos los inputs con los valores actuales del cliente
  useEffect(() => {
    if (visible) {
      setForm({
        nombrePila: nombrePila ?? "",
        apPaterno: apPaterno ?? "",
        apMaterno: apMaterno ?? "",
      });
      setError("");
    }
  }, [visible, nombrePila, apPaterno, apMaterno]);

  const handleChange = (campo) => (e) => {
    setForm((prev) => ({ ...prev, [campo]: e.target.value }));
    if (error) setError("");
  };

  const handleActualizar = async () => {
    const nombre = (form.nombrePila || "").trim();
    const apellP = (form.apPaterno || "").trim();

    if (!nombre || !apellP) {
      setError("Nombre y apellido paterno son obligatorios");
      return;
    }

    setError("");

    try {
      const resultado = await onActualizar({
        nombrePila: nombre,
        apPaterno: apellP,
        apMaterno: (form.apMaterno || "").trim(),
      });

      // Solo cerramos si la actualización fue exitosa
      if (resultado !== false) {
        setVisible(false);
      }
    } catch (err) {
      console.error("Error al actualizar el nombre del cliente:", err);
    }
  };

  const contenidoPopover = (
    <div style={{ width: 260 }}>
      <p style={{ marginBottom: 8, fontWeight: "bold" }}>Editar nombre del cliente</p>

      <label style={{ display: "block", marginBottom: 2 }}>Nombre(s)</label>
      <Input
        placeholder="Nombre(s)"
        value={form.nombrePila}
        onChange={handleChange("nombrePila")}
        style={{ marginBottom: 8 }}
      />

      <label style={{ display: "block", marginBottom: 2 }}>Apellido paterno</label>
      <Input
        placeholder="Apellido paterno"
        value={form.apPaterno}
        onChange={handleChange("apPaterno")}
        style={{ marginBottom: 8 }}
      />

      <label style={{ display: "block", marginBottom: 2 }}>Apellido materno</label>
      <Input
        placeholder="Apellido materno (opcional)"
        value={form.apMaterno}
        onChange={handleChange("apMaterno")}
        style={{ marginBottom: 8 }}
      />

      {error && (
        <p style={{ color: "#ff4d4f", marginBottom: 8, fontSize: 12 }}>{error}</p>
      )}

      <Button
        type="primary"
        block
        loading={cargando}
        onClick={handleActualizar}
      >
        Actualizar
      </Button>
    </div>
  );

  return (
    <Popover
      content={contenidoPopover}
      title="Editar nombre del cliente"
      trigger="click"
      open={visible}
      onOpenChange={(v) => setVisible(v)}
    >
      <Button icon={<EditOutlined />} type="link" size="small">
        Editar
      </Button>
    </Popover>
  );
};

export default PopInputEditarCliente;
