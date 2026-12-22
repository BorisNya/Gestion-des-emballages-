export const MOVEMENT_TYPES = [
  "Réception",
  "Sortie",
  "Retour client",
  "Casse",
] as const;

export type MovementType = (typeof MOVEMENT_TYPES)[number];
export type DamageSource = "available" | "circulating";
export type PageName = "dashboard" | "stock" | "movements" | "history" | "depots" | "validation" | "debts" | "closures" | "super-admin" | "personnel" | "dg-dashboard" | "chef-depot" | "responsable-emballage" | "client-portail" | "partenaire-portail" | "create-user";

export interface PackagingItem {
  id: string;
  name: string;
  unit: string;
  available: number;
  circulating: number;
  threshold: number;
}

export interface PackagingMovement {
  id: string;
  type: MovementType;
  packageId: string;
  quantity: number;
  partner: string;
  date: string;
  note: string;
  damageSource: DamageSource | "";
  createdAt: string;
}

export interface PackagingData {
  packages: PackagingItem[];
  movements: PackagingMovement[];
}

export interface NewPackagingItem {
  name: string;
  unit: string;
  available: number;
  circulating: number;
  threshold: number;
}

export interface NewPackagingMovement {
  type: MovementType;
  packageId: string;
  quantity: number;
  partner: string;
  date: string;
  note: string;
  damageSource?: DamageSource;
}

export const PAGE_TITLES: Record<PageName, string> = {
  dashboard: "Vue d'ensemble",
  stock: "Mes emballages",
  movements: "Mouvements de stock",
  history: "Historique",
  depots: "Dépôts",
  validation: "Validations",
  debts: "Dettes",
  closures: "Clôtures",
  "super-admin": "Super Admin",
  personnel: "Personnel",
  "dg-dashboard": "Tableau de bord DG",
  "chef-depot": "Chef de Dépôt",
  "responsable-emballage": "Responsable Emballages",
  "client-portail": "Portail Client",
  "partenaire-portail": "Portail Partenaire",
  "create-user": "Créer un utilisateur",
};

export const EMPTY_PACKAGING_DATA: PackagingData = {
  packages: [],
  movements: [],
};

export function localDateISO(date = new Date()): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export function formatDate(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function movementErrorMessage(error: unknown): string {
  if (!(error instanceof Error)) return "Une erreur est survenue. RÃ©essayez.";
  if (error.message.includes("Invalid login credentials")) {
    return "Adresse e-mail ou mot de passe incorrect.";
  }
  if (error.message.includes("Failed to fetch")) {
    return "Connexion Ã  Supabase impossible. VÃ©rifiez votre Internet et la configuration.";
  }
  if (error.message.includes("23505")) {
    return "Un emballage porte dÃ©jÃ  ce nom dans le dÃ©pÃ´t.";
  }
  if (error.message.includes("42501") || error.message.includes("PGRST301")) {
    return "AccÃ¨s refusÃ©. VÃ©rifiez que votre compte est autorisÃ©.";
  }
  if (
    error.message.includes("Stock insuffisant") ||
    error.message.includes("Retour supÃ©rieur") ||
    error.message.includes("QuantitÃ© supÃ©rieure") ||
    error.message.includes("Type de mouvement")
  ) {
    return error.message;
  }
  return error.message;
}
