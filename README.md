# Gestion des emballages

Application React + TypeScript organisée en MVC :

- `src/models` : modèles, types et règles du domaine.
- `src/services` : accès Supabase et persistance.
- `src/controllers` : état de l'application et orchestration des opérations.
- `src/views` : composants de l'interface.

## Démarrer en local

1. Installer Node.js 20.19+ ou 22.12+.
2. Installer les dépendances avec `npm install`.
3. Créer `.env.local` à partir de `.env.example`, puis renseigner l'URL Supabase et la clé publique.
4. Sauvegarder la base, puis exécuter `supabase/final-migration.sql` une seule fois dans le SQL Editor de Supabase.
5. Créer les comptes autorisés dans Supabase Authentication.
6. Lancer `npm run dev`.

Pour vérifier la compilation de production, lancer `npm run build`.

La clé `publishable` est prévue pour le navigateur. Ne jamais utiliser la clé `service_role` côté client. Les stocks et mouvements sont partagés par les utilisateurs authentifiés et protégés par les politiques RLS du schéma SQL.
