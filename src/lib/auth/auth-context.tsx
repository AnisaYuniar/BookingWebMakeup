"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { usePathname } from "next/navigation";
import {
  getPostLoginPath,
  resolveUserRole,
  type AppRole,
} from "@/lib/auth/roles";

export type AuthStateValue = {
  user: User | null;
  displayName: string | null;
  role: AppRole;
  loading: boolean;
  accountHref: string;
};

const DEFAULT_AUTH: AuthStateValue = {
  user: null,
  displayName: null,
  role: "CLIENT",
  loading: false,
  accountHref: "/login",
};

const AuthContext = createContext<AuthStateValue>(DEFAULT_AUTH);

function deriveDisplayName(
  dbName: string | null | undefined,
  user: User,
): string {
  const candidate =
    dbName?.trim() ||
    (typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name.trim()
      : "") ||
    (typeof user.user_metadata?.name === "string"
      ? user.user_metadata.name.trim()
      : "") ||
    user.email?.split("@")[0]?.trim() ||
    "Account";

  const firstToken = candidate.split(/\s+/)[0] || candidate;
  return firstToken.length <= 16 ? firstToken : `${firstToken.slice(0, 15)}…`;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [role, setRole] = useState<AppRole>("CLIENT");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    ) {
      return;
    }

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    void import("@/utils/supabase/client").then(({ createClient }) => {
      if (cancelled) return;
      const supabase = createClient();

      const syncUser = async (authUser: User | null) => {
        if (cancelled) return;
        if (!authUser) {
          setUser(null);
          setDisplayName(null);
          setRole("CLIENT");
          setLoading(false);
          return;
        }

        setLoading(true);
        let resolvedRole: AppRole = resolveUserRole(
          authUser.app_metadata?.role,
          null,
        );
        let resolvedName = deriveDisplayName(null, authUser);

        try {
          const { data: row } = await supabase
            .from("User")
            .select("name, role")
            .eq("id", authUser.id)
            .maybeSingle();

          if (cancelled) return;
          resolvedRole = resolveUserRole(
            authUser.app_metadata?.role,
            row?.role,
          );
          resolvedName = deriveDisplayName(row?.name, authUser);
        } catch {
          // Keep metadata fallback when offline or row not yet synced
        }

        if (cancelled) return;
        setUser(authUser);
        setRole(resolvedRole);
        setDisplayName(resolvedName);
        setLoading(false);
      };

      void supabase.auth
        .getUser()
        .then(({ data }) => syncUser(data.user ?? null))
        .catch(() => {
          if (!cancelled) {
            setLoading(false);
          }
        });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        void syncUser(session?.user ?? null);
      });
      unsubscribe = () => subscription.unsubscribe();
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [pathname]);

  const value = useMemo<AuthStateValue>(
    () => ({
      user,
      displayName,
      role,
      loading,
      accountHref: user ? getPostLoginPath(role) : "/login",
    }),
    [user, displayName, role, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthStateValue {
  return useContext(AuthContext);
}
