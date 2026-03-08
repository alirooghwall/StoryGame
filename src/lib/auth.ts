import { v4 as uuidv4 } from "uuid";

export const ANON_USER_COOKIE = "anon_user_id";

export function generateUserId(): string {
  return uuidv4();
}
