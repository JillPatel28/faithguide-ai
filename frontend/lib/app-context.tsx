"use client";

/**
 * FaithGuide AI - Application Context
 * 
 * Global state management for denomination selection, theme preferences,
 * and other app-wide settings.
 */

import React, { createContext, useContext, useState, useCallback, ReactNode } from "react";

// ============================================================
// Types
// ============================================================

export type Denomination = "catholic" | "protestant" | "orthodox" | "non-denominational";

export interface AppState {
  denomination: Denomination;
  sidebarOpen: boolean;
}

export interface AppContextType extends AppState {
  setDenomination: (d: Denomination) => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
}

// ============================================================
// Denomination metadata
// ============================================================

export const DENOMINATIONS: Record<Denomination, { label: string; icon: string; description: string }> = {
  catholic: {
    label: "Catholic",
    icon: "⛪",
    description: "Bible + Catechism + Sacred Tradition",
  },
  protestant: {
    label: "Protestant",
    icon: "✝️",
    description: "Bible as primary authority",
  },
  orthodox: {
    label: "Orthodox",
    icon: "☦️",
    description: "Bible + Holy Tradition + Church Fathers",
  },
  "non-denominational": {
    label: "Non-Denominational",
    icon: "🕊️",
    description: "Bible-centered, broadly Christian",
  },
};

// ============================================================
// Context
// ============================================================

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [denomination, setDenominationState] = useState<Denomination>("non-denominational");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const setDenomination = useCallback((d: Denomination) => {
    setDenominationState(d);
  }, []);

  const toggleSidebar = useCallback(() => {
    setSidebarOpen((prev) => !prev);
  }, []);

  return (
    <AppContext.Provider
      value={{
        denomination,
        sidebarOpen,
        setDenomination,
        toggleSidebar,
        setSidebarOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextType {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within AppProvider");
  return context;
}
