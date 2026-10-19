import React, { useEffect, useState, useMemo } from "react";
import { Table, Button, Card, Dropdown, message, Modal } from "antd";
import { RightCircleTwoTone, FilePdfTwoTone, DeleteOutlined, EditTwoTone } from "@ant-design/icons";
import { Link, useParams, useNavigate } from "react-router-dom";
import "./cssOrdenTrabajo/DetallesOrdenTrabajo.css"; // Asegúrate de importar el archivo CSS
import { getOrdenTrabajoById, deleteOrdenTrabajo, getDetalleOrdenTrabajoDataById, getAllOrdenesTrabajoData } from "../../../apis/ApisServicioCliente/OrdenTrabajoApi";
//Importar Cliente para actualizar datos, solo el nombre
import { 
  updateCliente,
  getAllClienteData,
  getClienteById
} from "../../../apis/ApisServicioCliente/ClienteApi"; 
import PopInputEditarCliente from "./PopInputEditarCliente";
import { Api_Host } from "../../../apis/api";
import { cifrarId, descifrarId } from "../secretKey/SecretKey";
import { validarAccesoPorOrganizacion } from "../validacionAccesoPorOrganizacion";


const DetalleOrdenTrabajo = () => {
  const { orderIds } = useParams();
  const orderId=descifrarId(orderIds);
  const navigate = useNavigate();

  // Estados para almacenar cada parte de la información
  const [orderHeader, setOrderHeader] = useState(null); // Datos de la tabla "ordentrabajo"
  //const [receptorData, setReceptorData] = useState(null); // Datos del receptor (tabla "clientes")
  //const [companyData, setCompanyData] = useState(null); // Datos de la empresa (tabla "empresa")
  const [servicesData, setServicesData] = useState([]); // Datos de los servicios (tabla "servicio")
  // const [cotizacionData, setCotizacionData] = useState([]); // Datos de la cotización
  const [clientData, setClientData] = useState(null); // Datos del cliente (que contiene el id de la empresa)
  const [clienteCompleto, setClienteCompleto] = useState(null); // Registro completo del cliente (para editar nombre)
  const [actualizandoCliente, setActualizandoCliente] = useState(false); // Control de guardado del nombre
  const [recep, setRecep] = useState(null);
  const [empresa, setEmpresa] = useState(null);
  // const [estadoEmpresa, setEstadoEmpresa] = useState(null);
  const [estadoOrden, setEstadoOrden] = useState(null);
  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);
  const [IdCotizacion, setIdCotizacion] = useState([]); // Datos de los servicios (tabla "servicio")

  // Obtener el ID de la organización una sola vez
      const organizationId = useMemo(() => parseInt(localStorage.getItem("organizacion_id"), 10), []);

      useEffect(() => {
        const verificar = async () => {

          const acceso = await validarAccesoPorOrganizacion({
            fetchFunction: getAllOrdenesTrabajoData,
            organizationId,
            orderId,
            campoId: "id",
            navigate,
            mensajeError: "Acceso denegado a esta precotización.",
          });

          if (!acceso) return;
        };
    
        verificar();
      }, [organizationId, orderId, navigate]);

  // Obtiene el registro completo del cliente (nombrePila, apPaterno, apMaterno, correo, empresa...)
  // Se usa para precargar los campos del popover y para armar el payload del PUT
  const fetchClienteCompleto = async (clienteId) => {
    try {
      const response = await getClienteById(clienteId);
      return response.data;
    } catch (error) {
      console.warn("getClienteById falló, se intenta con getAllClienteData:", error);
      // Respaldo: buscar el cliente dentro de la lista paginada de clientes de la organización
      try {
        let res = await getAllClienteData(organizationId);
        let lista = Array.isArray(res.data) ? res.data : res.data?.results || [];
        let siguiente = Array.isArray(res.data) ? null : res.data?.next;
        let encontrado = lista.find((c) => String(c.id) === String(clienteId));
        let intentos = 0;

        while (!encontrado && siguiente && intentos < 20) {
          // La API devuelve next como "/api/allClientesData/..." y Api_Host ya incluye "/api"
          const urlSiguiente = siguiente.replace(/^\/api/, "");
          const pageRes = await Api_Host.get(urlSiguiente);
          lista = Array.isArray(pageRes.data) ? pageRes.data : pageRes.data?.results || [];
          siguiente = Array.isArray(pageRes.data) ? null : pageRes.data?.next;
          encontrado = lista.find((c) => String(c.id) === String(clienteId));
          intentos += 1;
        }

        return encontrado || null;
      } catch (fallbackError) {
        console.error("Error al obtener el cliente con getAllClienteData:", fallbackError);
        return null;
      }
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Llamada al nuevo endpoint
        const detailResponse = await getDetalleOrdenTrabajoDataById(orderId);
        const data = detailResponse.data;
        //console.log("data: ", data);
        await getOrdenTrabajoById(orderId);
        
        setClientData(data.cliente);

        // Cargamos el registro completo del cliente (necesario para editar su nombre)
        const clienteFull = await fetchClienteCompleto(data.cliente.id);
        setClienteCompleto(clienteFull);
        setEmpresa(data.empresa);
        setRecep(data.receptor);
        setEstadoOrden(data.estado);
        
        // Si en la respuesta tienes algo como data.orden con info adicional (código, etc.)
        setOrderHeader(data.orden);
        setIdCotizacion(data.cotizacion);
        // Si la respuesta ya incluye los servicios con todo lo que necesitas:
        //  (cantidad, notas, nombreServicio, etc.)
        // simplemente los asignas a tu tabla
        //console.log("data.servicios:", data.servicios);
        setServicesData(data.servicios);

        // Si necesitas un "método" adicional, tendrías que mapear
        // y hacer llamadas a getMetodoById(...) como hacías antes.
      } catch (error) {
        console.error("Error al obtener el detalle de la orden:", error);
        const status = error.response?.status;
        if (status === 403 || status === 404|| status === 500) {
          return navigate("/no-autorizado", { replace: true });
        }
      }
    };
    fetchData();
  }, [orderId, navigate]);
  

  const columnasServicios = [
    {
      title: "Nombre del servicio",
      key: "servicio",
      render: (text, record) => record.servicio.nombre,
    },
    {
      title: "Método",
      key: "metodo",
      render: (text, record) => record.servicio.metodo.codigo,
    },
    {
      title: "Cantidad",
      dataIndex: "cantidad",
      key: "cantidad",
    },
    {
      title: "Notas",
      dataIndex: "descripcion",
      key: "notas",
    },

  ];
  const handleDownloadPDF = async () => {
    try {
      const response = await fetch(`${Api_Host.defaults.baseURL}/ordentrabajo/${orderId}/pdf`, {
        method: "GET",
        headers: {
        },
      });
  
      if (!response.ok) {
        throw new Error("No se pudo descargar el PDF");
      }
  
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
  
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `orden_trabajo_${orderHeader?.codigo}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
  
      window.URL.revokeObjectURL(url);
      message.success("PDF descargado correctamente");
    } catch (error) {
      console.error("Error al descargar el PDF:", error);
      message.error("Hubo un error al descargar el PDF");
    }
  };
  

    // Función para mostrar el modal de eliminación
    const showDeleteModal = () => {
      setIsDeleteModalVisible(true);
    };

      // Función para cancelar la eliminación
  const handleCancelDelete = () => {
    setIsDeleteModalVisible(false);
  };

  // Función para confirmar la eliminación
  const handleConfirmDelete = async () => {
    try {
      await deleteOrdenTrabajo(orderId);
      message.success("Orden de trabajo eliminada exitosamente");
      setIsDeleteModalVisible(false);
      // Redirige a la lista de órdenes o a la página que desees
      navigate("/generar_orden");
    } catch (error) {
      console.error("Error al eliminar la orden de trabajo:", error);
      message.error("Hubo un error al eliminar la orden de trabajo");
    }
  };

  // Maneja la actualización del nombre del cliente (nombrePila, apPaterno, apMaterno)
  const handleActualizarCliente = async ({ nombrePila, apPaterno, apMaterno }) => {
    if (!clientData?.id) {
      message.error("No se encontró el id del cliente");
      return false;
    }

    if (!clienteCompleto) {
      message.error("No se pudieron cargar los datos del cliente para actualizarlo");
      return false;
    }

    setActualizandoCliente(true);
    try {
      // El PUT /cliente/{id}/ exige todos los campos obligatorios,
      // por eso partimos del registro completo y solo cambiamos los nombres
      const payload = {
        ...clienteCompleto,
        nombrePila,
        apPaterno,
        apMaterno,
        empresa: clienteCompleto.empresa?.id ?? clienteCompleto.empresa, // debe enviarse como pk
      };
      // titulo solo se envía si venía en el registro (para no borrarlo con null)
      if ("titulo" in clienteCompleto) {
        payload.titulo = clienteCompleto.titulo?.id ?? clienteCompleto.titulo ?? null;
      }
      // nombreCompleto es calculado por el backend, no existe en el modelo
      delete payload.nombreCompleto;
      delete payload.codigopostalcliente; // alias de codigoPostalCliente (ya viene en el registro)

      await updateCliente(clientData.id, payload);

      // Actualizamos los estados locales para reflejar el cambio sin recargar
      setClienteCompleto((prev) => ({ ...prev, nombrePila, apPaterno, apMaterno }));
      setClientData((prev) => ({
        ...prev,
        nombreCompleto: `${nombrePila} ${apPaterno} ${apMaterno || ""}`.trim(),
      }));

      message.success("Nombre del cliente actualizado correctamente");
      return true;
    } catch (error) {
      console.error("Error al actualizar el nombre del cliente:", error);
      message.error("No se pudo actualizar el nombre del cliente");
      return false;
    } finally {
      setActualizandoCliente(false);
    }
  };

  // const menu = (
  //   <Menu>
  //     <Menu.Item key="1" icon={<RightCircleTwoTone />}>
  //       <Link to={`/detalles_cotizaciones/${cifrarId(IdCotizacion.id)}`}>Ir a cotización</Link>
  //     </Menu.Item>

      
  //     <Menu.Item key="3" icon={<EditTwoTone />} >
  //     <Link to={`/editarOrdenTrabajo/${cifrarId(orderId)}`}>Editar OT</Link>
  //     </Menu.Item>

  //     <Menu.Item key="4" icon={<FilePdfTwoTone />} onClick={handleDownloadPDF}>
  //     Descargar PDF
  //     </Menu.Item>

  //     {/* Nueva opción para eliminar la orden de trabajo */}
  //     <Menu.Item key="5" icon={<DeleteOutlined style={{ color: 'red' }}/>} onClick={showDeleteModal}>
  //       Eliminar Orden de Trabajo
  //     </Menu.Item>
  //   </Menu>

  // );

  const menuItems = [
    {
      key:"1",
      icon: <RightCircleTwoTone />,
      label: <Link to={`/detalles_cotizaciones/${cifrarId(IdCotizacion.id)}`}>Ir a cotización</Link>
    },
    {
      key:"3",
      icon:<EditTwoTone />,
      label:<Link to={`/editarOrdenTrabajo/${cifrarId(orderId)}`}>Editar OT</Link>
    },
    {
      key:"4",
      icon:<FilePdfTwoTone />,
      label:<span onClick={handleDownloadPDF}>Descargar PDF</span>
    },
    {
      key:"5",
      icon:<DeleteOutlined style={{ color: 'red' }}/>,
      label:<span onClick={showDeleteModal}>Eliminar Orden de Trabajo</span>
    }
  ]
  return (
    <div className="container">
      <h1 className="page-title">Detalles de la Orden de Trabajo: {orderHeader?.codigo || orderId}</h1>
      <div className="button-container">
        <Dropdown menu={{items:menuItems}} placement="bottomRight" arrow>
          <Button type="primary" className="action-button">
            Acciones para orden de trabajo
          </Button>
        </Dropdown>
      </div>

      <Card className="info-card" title="Información del Cliente y Empresa" bordered={false}>
        {orderHeader && clientData && recep && empresa && (
          <>
            <p>
              <strong>Cliente:</strong> {clientData.nombreCompleto}
              <PopInputEditarCliente
                nombrePila={clienteCompleto?.nombrePila ?? ""}
                apPaterno={clienteCompleto?.apPaterno ?? ""}
                apMaterno={clienteCompleto?.apMaterno ?? ""}
                cargando={actualizandoCliente}
                onActualizar={handleActualizarCliente}
              />
            </p>
            <p><strong>Receptor:</strong> {recep.nombreCompleto}</p>
            <p><strong>Empresa:</strong> {empresa.nombre}</p>

            <p><strong>Dirección del Cliente:</strong></p>
            <ul>
              <li><strong>Calle:</strong> {clientData.direccion?.calle}</li>
              <li><strong>Número:</strong> {clientData.direccion?.numero}</li>
              <li><strong>Colonia:</strong> {clientData.direccion?.colonia}</li>
              <li><strong>Ciudad:</strong> {clientData.direccion?.ciudad}</li>
              <li><strong>Estado:</strong> {clientData.direccion?.estado}</li>
              <li><strong>Código Postal:</strong> {clientData.direccion?.codigoPostal}</li>
            </ul>

            <p><strong>Dirección de la Empresa:</strong></p>
            <ul>
              <li><strong>Calle:</strong> {empresa.direccion?.calle}</li>
              <li><strong>Número:</strong> {empresa.direccion?.numero}</li>
              <li><strong>Colonia:</strong> {empresa.direccion?.colonia}</li>
              <li><strong>Ciudad:</strong> {empresa.direccion?.ciudad}</li>
              <li><strong>Estado:</strong> {empresa.direccion?.estado}</li>
              <li><strong>Código Postal:</strong> {empresa.direccion?.codigoPostal}</li>
            </ul>

            <p><strong>Estado de la Orden:</strong> {estadoOrden.nombre || "Cargando..."}</p>
          </>
        )}
      </Card>

      <h2 className="concepts-title">Conceptos Asociados</h2>
      <Table
        className="services-table"
        dataSource={servicesData}
        columns={columnasServicios}
        bordered
        pagination={false}
        rowKey={(record) => record.uid}// O si tu record tiene id
      />

      {/* Modal de confirmación para eliminación */}
      <Modal
        title="Confirmar eliminación"
        visible={isDeleteModalVisible}
        onOk={handleConfirmDelete}
        onCancel={handleCancelDelete}
        okText="Eliminar"
        cancelText="Cancelar"
      >
        <p>¿Estás seguro de que deseas eliminar esta orden de trabajo?</p>
      </Modal>
    </div>
  );
};

export default DetalleOrdenTrabajo;
