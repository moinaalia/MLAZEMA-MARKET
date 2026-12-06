# MLAZEMA MARKET

Première version fonctionnelle Next.js / PostgreSQL / Prisma.

## Installation

1. Installer Node.js 24+ et PostgreSQL.
2. `npm install`
3. Copier `.env.example` vers `.env.local` et remplacer les valeurs.
4. `npm run db:generate`
5. `npm run db:check` inspecte les tables/colonnes attendues sans rien modifier.
6. Sauvegarder toute base existante et examiner les écarts avant d’appliquer une migration Prisma. Ne pas lancer `db:push` sur une base contenant des données sans sauvegarde et inspection préalable.
7. `npm run dev`

## Sécurité

- Le rôle est vérifié côté middleware et dans les routes API.
- Les mots de passe utilisent bcrypt avec coût 12.
- Les sessions sont signées, HttpOnly, SameSite=Lax et Secure en production.
- Zod valide les entrées API.
- Le panier visiteur est conservé en base et lié à un cookie HttpOnly.
- Les commandes recalculent prix, disponibilité, stock et frais côté serveur puis utilisent une transaction sérialisable.
- Le client peut commander sans créer de compte; son nom, son téléphone, son quartier et son adresse sont enregistrés avec la commande pour la livraison.
- Chaque numéro ayant commandé dispose d’un solde fidélité; les ajustements de points par le propriétaire exigent un motif et sont historisés. Les points ne sont pas attribués automatiquement tant qu’une règle commerciale n’a pas été définie.
- Le client peut envoyer un avis lié à sa commande en confirmant sa référence et son téléphone. Les avis sont visibles et gérés uniquement dans l’espace propriétaire.
- Le tableau de suivi affiche les clients estimés par numéros distincts, le volume de commandes, les ventes livrées en KMF, les commandes annulées/rejetées et les commentaires.
- L’espace propriétaire est vérifié par rôle et par identifiant `OWNER_USER_ID`, y compris dans les API. STAFF et autres comptes ADMIN n’y ont pas accès.
- Le tableau propriétaire gère produits, photos, promotions, catégories, clients, commandes, zones, frais et paramètres.
- Le compteur de visites déduplique chaque visiteur par jour avec un identifiant aléatoire et un HMAC; aucune adresse IP ni donnée client n’est enregistrée dans les statistiques.
- Les formulaires mutants contrôlent l'origine.
- La plateforme redirige vers HTTPS en production.
- Ne stockez jamais `.env.local`, les clés ou sauvegardes dans Git.

## Sauvegarde

Installer `pg_dump`, configurer `DATABASE_URL`, puis exécuter `npm run db:backup`. Les photos doivent être sauvegardées séparément.

## WhatsApp et paiement

Après l'enregistrement réussi d'une commande, le client peut ouvrir WhatsApp vers le numéro configuré par le propriétaire (par défaut +269 462 6213) avec un message prérempli. Aucun message n'est envoyé automatiquement. Une API WhatsApp Business et ses identifiants vérifiés sont nécessaires pour l'envoi automatisé. Aucun paiement en ligne n'est activé; le total affiché est à régler à la livraison.

## Configuration requise

`DATABASE_URL` doit pointer vers PostgreSQL, `SESSION_SECRET` et `VISITOR_HASH_SECRET` doivent être des clés aléatoires fortes, `OWNER_USER_ID` doit viser le compte propriétaire, et `NEXT_PUBLIC_SITE_URL` doit correspondre exactement à l'origine du site. La base doit contenir les tables du schéma Prisma. Aucune migration ni synchronisation de base n'est exécutée automatiquement par l'application. Le compte propriétaire et au moins une zone de livraison active doivent être configurés avant l’exploitation.

Pour configurer le propriétaire sans mot de passe codé dans l’application : configurer `DATABASE_URL`, `SESSION_SECRET` et `VISITOR_HASH_SECRET` dans `.env.local`; inspecter/sauvegarder la base puis appliquer l’évolution de schéma requise; démarrer le site et créer le compte via `/register`; arrêter le serveur puis exécuter `npm run owner:setup`. La commande demande le téléphone et exige la saisie de `PROMOUVOIR`; elle n’affiche et ne modifie aucun mot de passe. Elle attribue `ADMIN` et affiche l’ID à inscrire dans `OWNER_USER_ID`. Redémarrer ensuite le serveur. Ne jamais committer `.env.local`.

Les nouveaux champs de promotions, suspension client, visites, paramètres, commentaires et fidélité demandent une évolution de schéma PostgreSQL à planifier après sauvegarde et comparaison de la base réelle. Les photos sont actuellement écrites dans `public/uploads/products`; un déploiement multi-instance/éphémère doit configurer un stockage persistant partagé avant l’usage en production.

## Lancement

Avant mise en production : politique CSRF adaptée, CSP complète, stockage d'images, migration PostgreSQL, création du premier administrateur par procédure contrôlée, test Playwright, analyse des dépendances, sauvegardes automatisées et audit professionnel externe.
