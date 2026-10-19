//facturaservicio/
import { Api_Host } from "../api";

export const createServicioFactura = (data) => Api_Host.post('/facturaservicio/', data);

export const updateServicioFactura = async (id, data) => {
  try {
    const response = await Api_Host.patch(`/facturaservicio/${id}/`, data);
    return response.data;
  } catch (error) {
    console.error("Error en updateServicioFactura:", error.response?.data || error.message);
    throw error;
  }
};

export const deleteServicioFactura = async (id) => {
  try {
    const response = await Api_Host.delete(`/facturaservicio/${id}/`);
    return response.data;
  } catch (error) {
    console.error("Error en deleteServicioFactura:", error.response?.data || error.message);
    throw error;
  }
};