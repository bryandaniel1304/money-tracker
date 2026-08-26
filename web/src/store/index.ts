import { create } from "zustand";
import { persist } from "zustand/middleware";

interface AppState {
  sidebarOpen: boolean;
  theme: "light" | "dark" | "system";
  currency: string;
  aiChatOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  setTheme: (theme: "light" | "dark" | "system") => void;
  setCurrency: (currency: string) => void;
  setAiChatOpen: (open: boolean) => void;
  toggleAiChat: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      sidebarOpen: true,
      theme: "system",
      currency: "IDR",
      aiChatOpen: false,
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
      setTheme: (theme) => set({ theme }),
      setCurrency: (currency) => set({ currency }),
      setAiChatOpen: (open) => set({ aiChatOpen: open }),
      toggleAiChat: () => set((s) => ({ aiChatOpen: !s.aiChatOpen })),
    }),
    { name: "money-tracker-app" }
  )
);
