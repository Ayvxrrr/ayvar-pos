import {
  IoGridOutline, IoCartOutline, IoCubeOutline, IoLayersOutline, IoPricetagsOutline,
  IoPeopleOutline, IoStatsChartOutline, IoShieldCheckmarkOutline, IoSettingsOutline,
  IoDocumentTextOutline,
} from "react-icons/io5";

export const navigation = [
  { label: "Dashboard", path: "/panel", icon: IoGridOutline, roles: ["admin", "cashier", "warehouse"] },
  { label: "Ventas", path: "/panel/ventas", icon: IoCartOutline, roles: ["admin", "cashier"] },
  { label: "Productos", path: "/panel/productos", icon: IoCubeOutline, roles: ["admin", "cashier", "warehouse"] },
  { label: "Categorías", path: "/panel/categorias", icon: IoPricetagsOutline, roles: ["admin"] },
  { label: "Inventario", path: "/panel/inventario", icon: IoLayersOutline, roles: ["admin", "warehouse"] },
  { label: "Clientes", path: "/panel/clientes", icon: IoPeopleOutline, roles: ["admin", "cashier"] },
  { label: "Reportes", path: "/panel/reportes", icon: IoStatsChartOutline, roles: ["admin"] },
  { label: "Usuarios", path: "/panel/usuarios", icon: IoShieldCheckmarkOutline, roles: ["admin"] },
  { label: "Configuración", path: "/panel/configuracion", icon: IoSettingsOutline, roles: ["admin"] },
  { label: "Auditoría", path: "/panel/auditoria", icon: IoDocumentTextOutline, roles: ["admin"] },
];
export function canAccess(role, path) {
  return navigation.find(item => item.path === path)?.roles.includes(role) ?? false;
}
