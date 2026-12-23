import { useCallback, useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import type {
  DamageSource,
  MovementType,
  NewPackagingItem,
  NewPackagingMovement,
  PageName,
  PackagingData,
} from "../models/packaging";
import {
  EMPTY_PACKAGING_DATA,
  movementErrorMessage,
} from "../models/packaging";
import {
  createPackagingItem,
  createPackagingMovement,
  fetchPackagingData,
  removePackagingSubscription,
  subscribeToPackagingChanges,
} from "../services/packagingService";
import { isSupabaseConfigured, supabase } from "../services/supabaseClient";

export interface PackagingController {
  user: User | null;
  data: PackagingData;
  page: PageName;
  authLoading: boolean;
  loading: boolean;
  saving: boolean;
  authError: string;
  dataError: string;
  movementError: string;
  packageError: string;
  movementOpen: boolean;
  packageOpen: boolean;
  stockSearch: string;
  movementSearch: string;
  movementFilter: MovementType | "";
  historySearch: string;
  historyFilter: MovementType | "";
  configured: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  setPage: (page: PageName) => void;
  setMovementOpen: (open: boolean) => void;
  setPackageOpen: (open: boolean) => void;
  setStockSearch: (search: string) => void;
  setMovementSearch: (search: string) => void;
  setMovementFilter: (filter: MovementType | "") => void;
  setHistorySearch: (search: string) => void;
  setHistoryFilter: (filter: MovementType | "") => void;
  recordMovement: (movement: NewPackagingMovement) => Promise<boolean>;
  addPackage: (item: NewPackagingItem) => Promise<boolean>;
  clearDataError: () => void;
}

export function usePackagingController(): PackagingController {
  const [user, setUser] = useState<User | null>(null);
  const [data, setData] = useState<PackagingData>(EMPTY_PACKAGING_DATA);
  const [page, setPage] = useState<PageName>("dashboard");
  const [authLoading, setAuthLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [authError, setAuthError] = useState("");
  const [dataError, setDataError] = useState("");
  const [movementError, setMovementError] = useState("");
  const [packageError, setPackageError] = useState("");
  const [movementOpen, setMovementOpenState] = useState(false);
  const [packageOpen, setPackageOpenState] = useState(false);
  const [stockSearch, setStockSearch] = useState("");
  const [movementSearch, setMovementSearch] = useState("");
  const [movementFilter, setMovementFilter] = useState<MovementType | "">("");
  const [historySearch, setHistorySearch] = useState("");
  const [historyFilter, setHistoryFilter] = useState<MovementType | "">("");
  const refreshTimerRef = useRef<number | null>(null);

  const refresh = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setDataError("");
    try {
      setData(await fetchPackagingData());
    } catch (error) {
      setDataError(movementErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!supabase) {
      setAuthError("Configuration Supabase absente. Créez un fichier .env.local à partir de .env.example.");
      setAuthLoading(false);
      return;
    }
    let active = true;
    void supabase.auth.getSession().then(({ data: sessionData, error }) => {
      if (!active) return;
      if (error) {
        setAuthError(movementErrorMessage(error));
        setAuthLoading(false);
        return;
      }
      if (sessionData.session) setUser(sessionData.session.user);
      setAuthLoading(false);
    });
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        setUser(session?.user ?? null);
        return;
      }
      if (event === "SIGNED_OUT") {
        setUser(null);
        setData(EMPTY_PACKAGING_DATA);
        setPage("dashboard");
      }
    });
    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setData(EMPTY_PACKAGING_DATA);
      return;
    }
    void refresh();
  }, [user, refresh]);

  useEffect(() => {
    if (!user || !isSupabaseConfigured) return;
    const channel = subscribeToPackagingChanges(() => {
      if (refreshTimerRef.current !== null) window.clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = window.setTimeout(() => {
        void refresh();
      }, 250);
    });
    return () => {
      if (refreshTimerRef.current !== null) window.clearTimeout(refreshTimerRef.current);
      void removePackagingSubscription(channel);
    };
  }, [user, refresh]);

  const login = useCallback(async (email: string, password: string) => {
    if (!supabase) {
      setAuthError("Configuration Supabase absente. Créez un fichier .env.local à partir de .env.example.");
      return;
    }
    setAuthError("");
    setAuthLoading(true);
    try {
      const { data: result, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      setUser(result.user);
    } catch (error) {
      setAuthError(movementErrorMessage(error));
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) setDataError(movementErrorMessage(error));
  }, []);

  const setMovementOpen = useCallback((open: boolean) => {
    setMovementError("");
    setMovementOpenState(open);
  }, []);

  const setPackageOpen = useCallback((open: boolean) => {
    setPackageError("");
    setPackageOpenState(open);
  }, []);

  const recordMovement = useCallback(async (movement: NewPackagingMovement) => {
    const item = data.packages.find((candidate) => candidate.id === movement.packageId);
    if (!item) {
      setMovementError("Sélectionnez un emballage valide.");
      return false;
    }
    if (!Number.isSafeInteger(movement.quantity) || movement.quantity < 1) {
      setMovementError("Saisissez une quantité entière supérieure à zéro.");
      return false;
    }
    if (movement.type === "Sortie" && movement.quantity > item.available) {
      setMovementError(`Stock insuffisant : ${item.available} ${item.unit} disponible(s).`);
      return false;
    }
    if (movement.type === "Retour client" && movement.quantity > item.circulating) {
      setMovementError(`Retour supérieur aux consignes en circulation : ${item.circulating} ${item.unit}.`);
      return false;
    }
    if (movement.type === "Casse") {
      const source: DamageSource = movement.damageSource ?? "available";
      const sourceStock = source === "available" ? item.available : item.circulating;
      if (movement.quantity > sourceStock) {
        setMovementError("La quantité dépasse le stock disponible dans la catégorie sélectionnée.");
        return false;
      }
    }
    setSaving(true);
    setMovementError("");
    try {
      await createPackagingMovement(movement);
      await refresh();
      setMovementOpenState(false);
      return true;
    } catch (error) {
      setMovementError(movementErrorMessage(error));
      return false;
    } finally {
      setSaving(false);
    }
  }, [data.packages, refresh]);

  const addPackage = useCallback(async (item: NewPackagingItem) => {
    if (data.packages.some((existing) => existing.name.toLocaleLowerCase("fr") === item.name.toLocaleLowerCase("fr"))) {
      setPackageError("Un emballage porte déjà ce nom.");
      return false;
    }
    if (![item.available, item.circulating, item.threshold].every(Number.isSafeInteger) ||
      item.available < 0 || item.circulating < 0 || item.threshold < 0) {
      setPackageError("Le stock et le seuil doivent être des nombres entiers positifs ou nuls.");
      return false;
    }
    setSaving(true);
    setPackageError("");
    try {
      await createPackagingItem(item);
      await refresh();
      setPackageOpenState(false);
      return true;
    } catch (error) {
      setPackageError(movementErrorMessage(error));
      return false;
    } finally {
      setSaving(false);
    }
  }, [data.packages, refresh]);

  return {
    user, data, page, authLoading, loading, saving, authError, dataError,
    movementError, packageError, movementOpen, packageOpen, stockSearch,
    movementSearch, movementFilter, historySearch, historyFilter,
    configured: isSupabaseConfigured, login, logout, refresh, setPage,
    setMovementOpen, setPackageOpen, setStockSearch, setMovementSearch,
    setMovementFilter, setHistorySearch, setHistoryFilter, recordMovement,
    addPackage, clearDataError: () => setDataError(""),
  };
}
