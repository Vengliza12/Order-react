import { usersApi } from "../utils/usersApi";
import useApiRecords from "./useApiRecords";

export default function useUsers(enabled) {
  const { records: users, ...state } = useApiRecords(usersApi, enabled);
  return { users, ...state };
}
