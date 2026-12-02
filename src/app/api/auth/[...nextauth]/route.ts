// Exposes Auth.js endpoints at /api/auth/* (sign-in, callback, session, etc.)
import { handlers } from "@/auth";

export const { GET, POST } = handlers;
