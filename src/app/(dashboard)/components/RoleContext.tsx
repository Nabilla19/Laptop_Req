"use client";

import { createContext, useContext } from "react";
import type { UserSession } from "@/lib/session";

const RoleContext = createContext<UserSession>({
  role: "guest",
  username: "Guest",
  isAdmin: false,
});

export function RoleProvider({
  session,
  children,
}: {
  session: UserSession;
  children: React.ReactNode;
}) {
  return <RoleContext.Provider value={session}>{children}</RoleContext.Provider>;
}

export function useRole(): UserSession {
  return useContext(RoleContext);
}
