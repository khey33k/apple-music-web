# Musique — Interface Apple Music Web (Compatible Lovable)

Application web de musique fidèle à l'UI/UX d'**Apple Music** (React 19, Vite, TypeScript, Tailwind CSS v4), conçue pour fonctionner **100 % côté client** en production statique (dont **Lovable**).

## Fonctionnalités

- **UI/UX Apple Music** : barre latérale vitrée, mode clair & sombre, barre de lecture supérieure LCD avec progression intégrée, file d'attente **À suivre / Historique**, mini-lecteur mobile et vue plein écran **À l'écoute** avec fond dynamique flouté et **paroles synchronisées**.
- **Catalogue iTunes en direct** : Accueil, Nouveau, Radio, Recherche, fiches Album & Artiste (100 % côté client via CORS).
- **Serveur Musical (Navidrome / OpenSubsonic / Jellyfin)** : lecture intégrale **MP3 / FLAC / Lossless** directement depuis votre serveur personnel, avec mode direct HTTPS sur Lovable + proxy Edge Function optionnel.
- **Fichiers & Dossiers locaux** : glisser-déposer ou import d'un dossier complet avec lecture des tags ID3 / pochettes et sauvegarde locale IndexedDB.
- **Bot & Canal Telegram** : synchronisation des audios et import d'historique de canal 100 % côté client via l'API Telegram Bot.

## Déploiement sur Lovable

1. Poussez ce dossier sur un dépôt **GitHub**.
2. Importez le dépôt dans **Lovable** (stack détectée automatiquement : **React + Vite + TypeScript + Tailwind**).
3. Aucun serveur Node n'est requis en production :
   - **iTunes**, **Paroles (`lrclib.net`)**, **Fichiers locaux (IndexedDB)** et **Telegram Bot** fonctionnent nativement dans le navigateur.
   - Pour **Navidrome / Jellyfin** depuis un domaine HTTPS Lovable (`*.lovable.app`), exposez votre serveur en HTTPS (ex. Cloudflare Tunnel, Caddy ou Reverse Proxy) avec CORS activé, ou déployez la fonction optionnelle `supabase/functions/media-proxy/index.ts` sur **Lovable Cloud / Supabase** et collez son URL dans *Serveur Musical → Options Lovable*.

## Développement local

```bash
npm install
npm run dev
```
