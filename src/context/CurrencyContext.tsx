import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "../lib/api";
import type { Currency } from "../types";

interface CurrencyContextValue {
  currencies: Currency[];
  baseSymbol: string; // symbol of the first currency, used for cross-cutting analytics
  reload: () => Promise<void>;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currencies, setCurrencies] = useState<Currency[]>([]);

  const reload = useCallback(async () => {
    const res = await api.get<Currency[]>("/currencies");
    setCurrencies(res.data);
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const baseSymbol = currencies[0]?.symbol ?? "";

  return (
    <CurrencyContext.Provider value={{ currencies, baseSymbol, reload }}>
      {children}
    </CurrencyContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCurrencies() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error("useCurrencies must be used within CurrencyProvider");
  return ctx;
}
