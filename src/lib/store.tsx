import { createContext, useContext, useState, type ReactNode } from "react";
import { TREASURY } from "../config";
import { fetchRace, fetchSolPrice, fetchTape, type Interval, type Stock } from "./jup";
import { useLive, type Live } from "./live";
import { fetchActivity, fetchHoldings, type Activity, type Holdings } from "./treasury";

type Store = {
  iv: Interval;
  setIv: (i: Interval) => void;
  race: Live<Stock[]>;
  race24: Live<Stock[]>;
  tape: Live<Stock[]>;
  sol: Live<number | null>;
  holdings: Live<Holdings>;
  activity: Live<Activity>;
};

const Ctx = createContext<Store | null>(null);

/** One place that polls every live source, shared by all sections. */
export function DataProvider({ children }: { children: ReactNode }) {
  const [iv, setIv] = useState<Interval>("24h");
  const race24 = useLive(() => fetchRace("24h"), 30_000);
  const race1 = useLive(iv === "1h" ? () => fetchRace("1h") : null, 30_000, [iv]);
  const tape = useLive(fetchTape, 20_000);
  const sol = useLive(fetchSolPrice, 60_000);
  const t = TREASURY;
  const holdings = useLive(t ? () => fetchHoldings(t) : null, 30_000);
  const activity = useLive(t ? () => fetchActivity(t) : null, 90_000);
  const race = iv === "24h" ? race24 : race1;
  return <Ctx.Provider value={{ iv, setIv, race, race24, tape, sol, holdings, activity }}>{children}</Ctx.Provider>;
}

export function useData() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useData outside DataProvider");
  return s;
}
