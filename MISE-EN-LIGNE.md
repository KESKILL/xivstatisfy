# Mettre XIVStatisfy en ligne

Une fois en ligne, l'appli a une adresse en `https://…` que tu peux ouvrir sur ton téléphone
(et l'installer sur l'écran d'accueil), sans laisser ton PC allumé.

Le guide utilise **Render** (gratuit) et **GitHub**. Tu crées les comptes toi-même : je n'y ai pas accès.

## Avant de commencer : ce qui change en ligne

- **Ta clé FF Logs ne se règle plus depuis la page.** Tu la mets dans le tableau de bord de Render
  (étape 4). Personne d'autre ne peut la voir ni la changer.
- **Tes données locales ne suivent pas.** Notes de strats, souhaits, historique, checklist, planning…
  sont enregistrés dans chaque navigateur. La version en ligne démarre vide : clique sur « 💾 Sauvegarder »
  en bas de la page sur le PC, puis « 📂 Restaurer » sur la version en ligne avec ce fichier.
- **Le Live (ACT) marche mieux sur la version du PC** (`http://localhost:8080`), car ACT tourne sur le PC.
- **Le serveur gratuit s'endort** après 15 min sans visite : la première ouverture prend ~30 s.
- **L'adresse est publique** : n'importe qui qui la connaît peut utiliser l'appli (et donc ta clé FF Logs
  pour lire des logs publics). Ne la partage qu'avec tes amis.

## Amis, photos et événements : il faut un disque

Les comptes, photos, groupes et événements sont rangés dans un dossier du serveur. Avec l'offre gratuite de Render,
ce dossier est effacé à chaque redémarrage. L'appli refuse donc d'ouvrir cette partie en ligne tant qu'il n'y a pas
de dossier durable. Tout le reste marche en gratuit.

Pour l'activer sur Render :

1. Passe le service sur une offre payante (les disques n'existent pas en gratuit, voir <https://render.com/pricing>).
2. « Disks » → « Add Disk », chemin `/var/data`, 1 Go suffit pour commencer.
3. « Environment » → ajoute `DATA_DIR` avec la valeur `/var/data`.

Le dossier `data` de ton PC ne va jamais sur GitHub : il contient les comptes et les photos des joueurs.
Comme tu héberges des photos d'autres personnes, supprime ce qu'on te demande de supprimer, et ne partage
l'adresse qu'avec des gens que tu connais.

## 1. Mettre le code sur GitHub

1. Crée un compte sur <https://github.com> si tu n'en as pas.
2. Crée un **nouveau dépôt privé** (bouton « New »), nom : `xivstatisfy`.
3. Sur la page du dépôt, « uploading an existing file », puis glisse **tout le contenu du dossier sauf
   `config.json`, `minuteur-essai.txt` et le dossier `data`** (ta clé, un mot de passe et les comptes des joueurs : ils ne doivent jamais aller sur GitHub). Le fichier `.gitignore` le
   protège si tu utilises git ; en glisser-déposer, fais juste attention à ne pas le prendre.
4. « Commit changes ».

## 2. Créer le service sur Render

1. Crée un compte sur <https://render.com> (le plus simple : « Sign in with GitHub »).
2. « New » → « Blueprint », choisis le dépôt `xivstatisfy`. Render lit le fichier `render.yaml`.
3. Il te demande `FFLOGS_CLIENT_ID` et `FFLOGS_CLIENT_SECRET` : colle les valeurs de ton client FF Logs
   (sur <https://www.fflogs.com/api/clients/>). Tu peux aussi le faire plus tard dans « Environment ».
4. « Apply ». Au bout d'une minute, Render affiche l'adresse : `https://xivstatisfy-xxxx.onrender.com`.

## 3. Sur le téléphone

Ouvre l'adresse dans Chrome (Android) ou Safari (iPhone), puis « Ajouter à l'écran d'accueil ».

## Mettre à jour plus tard

Remplace les fichiers modifiés dans le dépôt GitHub : Render redéploie tout seul.
Pour rafraîchir les strats wtfdig : `npm run update-strats` sur le PC, puis envoie le dossier `public/strats`.
