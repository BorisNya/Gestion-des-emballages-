# Audit de conformité v2.0

## Livré dans cette évolution
- React + TypeScript avec architecture MVC.
- Authentification Supabase.
- Isolation des données prévue par société via company_id et RLS.
- Tables de société, appartenance, dépôts, affectations, stock ledger, dettes, règlements, approbations, journées, clôtures et audit.
- Fonctions transactionnelles pour soumettre, valider/refuser, régulariser et clôturer.
- Écrans React pour dépôts, validations, dettes et clôtures.
- Build de production validé.

## Déploiement SQL obligatoire
Exécuter une seule fois, dans Supabase SQL Editor, après sauvegarde :

1. supabase/final-migration.sql
2. Vérifier que les tables et fonctions sont visibles.
3. Vérifier les politiques RLS.
4. Exécuter bootstrap_tenant depuis la première connexion.

## Décisions encore à valider avec le client
- Liste définitive des types d'emballages et unités.
- Structure exacte des dépôts secondaires, clients et partenaires.
- Circuit de dette complet : acteur débiteur/créditeur et convention de signe.
- Règles détaillées de réouverture et corrections tardives.
- Mode hors ligne, stratégie de conflit et durée de conservation.
- Plan d'abonnement et période de grâce.

## Points non livrés en production
- Offline/PWA et file locale persistante.
- Génération PDF dédiée.
- Journal de dette/réconciliation complet avec écrans détaillés.
- Sauvegarde automatisée et procédure de restauration documentée.
- Tests automatisés end-to-end et tests de concurrence.

## Sécurité
- Ne jamais ajouter la clé service_role au dépôt ou au navigateur.
- Restaurer les données uniquement dans un environnement de préproduction avant migration réelle.
- La vérification finale croisée entre deux sociétés reste obligatoire.
