import { rolesApi } from "../utils/rolesApi";
import useApiRecords from "./useApiRecords";

export default function useRoles(enabled) {
  const { records: roles, ...state } = useApiRecords(rolesApi, enabled);
  return { roles, ...state };
}
