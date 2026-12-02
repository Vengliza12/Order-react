import { permissionsApi } from "../utils/permissionsApi";
import useApiRecords from "./useApiRecords";

export default function usePermissions(enabled) {
  const { records: permissions, ...state } = useApiRecords(
    permissionsApi,
    enabled,
  );
  return { permissions, ...state };
}
