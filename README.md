# XIVStatisfy `bêta 1.2`

**L'appli de fans pour suivre son personnage de Final Fantasy XIV.** Gratuite, en français et en anglais, pour Windows. En bêta : dis-moi ce qui coince dans les [Issues](https://github.com/KESKILL/xivstatisfy/issues).

Créée par **Cheeki Breeki [Lich]**.

**English:** a free fan-made companion for your Final Fantasy XIV character: collections, jobs, items, hunts and guides. The app is fully available in English. It follows your system language the first time, and you can change it in Settings.

### [⬇ Télécharger l'installateur](https://github.com/KESKILL/xivstatisfy/releases/latest/download/XIVStatisfy-Installation.exe) · [Voir la présentation](https://keskill.github.io/xivstatisfy/)

![L'aperçu d'un personnage : portrait, niveau de joueur et collections](docs/images/apercu.jpg)

## Ce qu'elle fait

| | |
|---|---|
| **Collections**<br>Montures, mascottes, hauts faits, reliques, coiffures, cartes… Ce que tu as, ce qui te manque, et comment l'obtenir.<br><br>![Collections](docs/images/collections.jpg) | **Jobs et équipement**<br>Tes niveaux, ce que tu portes, les pièces à changer en premier et les meilleurs ensembles par job.<br><br>![Jobs](docs/images/jobs.jpg) |
| **Tous les objets du jeu**<br>Où acheter, échanger, fabriquer ou trouver chaque objet, avec le prix du marché et l'arme en 3D.<br><br>![Objets](docs/images/objets.jpg) | **Chasse et exploration**<br>Points d'apparition, minuteurs, cartes au trésor, panoramas et quêtes.<br><br>![Chasse](docs/images/chasse.jpg) |
| **Guides en français**<br>Débuter, s'équiper, gagner des gils, faire ses reliques, étape par étape.<br><br>![Guides](docs/images/guides.jpg) | **Eurêka, Bozja, Lunule et raids**<br>Guides, minuteurs, récompenses et strats avec leur timeline.<br><br>![Guide d'Eurêka](docs/images/guide.jpg) |

Et aussi : tes combats FF Logs, un simulateur d'artisanat, la récolte, la pêche en mer, les sous-marins, la félicité insulaire,
le mini cactpot, le carnet de Khloé, un profil avec un niveau de joueur, et des thèmes pour changer l'apparence.

## Installer

1. Télécharge [XIVStatisfy-Installation.exe](https://github.com/KESKILL/xivstatisfy/releases/latest/download/XIVStatisfy-Installation.exe).
2. Lance-le et suis la fenêtre. Pas besoin d'être administrateur.
3. Ouvre l'appli avec son icône et cherche ton personnage.

Il faut Windows 10 ou 11, Microsoft Edge (ou Chrome) et une connexion internet.
Le programme n'est pas signé : Windows peut afficher un avertissement « éditeur inconnu ».

**Mettre à jour :** l'appli le fait toute seule quand tu l'ouvres, à partir de la bêta 1.2. Depuis la 1.1, lance une fois le nouvel installateur. Réglages, notes et clé sont gardés.
**Désinstaller :** Paramètres de Windows, Applications.
**Changer de langue :** dans l'appli, Paramètres, Langue.

## Questions

**Les modèles 3D sont-ils livrés avec ?**
Non. Ce dépôt et l'installateur ne contiennent aucun modèle du jeu. L'appli les lit, en lecture seule, dans Final Fantasy XIV
installé sur ton PC. L'installateur cherche le jeu tout seul, et tu peux choisir son dossier. Sans le jeu, tout le reste marche.

**Pourquoi mes combats ne s'affichent pas ?**
Il faut ta propre clé FF Logs, gratuite. L'appli explique comment la créer, dans Contenu. Elle reste sur ton PC.

**Où sont mes données ?**
Sur ton PC, dans le dossier de l'appli. Les amis, photos et événements ne se partagent entre joueurs que si vous utilisez le même serveur.

## Lancer depuis le code

Avec [Node.js](https://nodejs.org) 18 ou plus récent, sans rien installer d'autre :

```
node server.js
```

Puis ouvre <http://localhost:8080>. Pour fabriquer l'installateur sous Windows : `node app-pc/construire.js`.

## Crédits

Données de Teamcraft, wtfdig, ffxiv-huntmaps-maker et HuntHelper : voir [CREDITS.md](CREDITS.md).

FINAL FANTASY XIV © SQUARE ENIX. Projet de fans, sans but commercial, ni affilié à Square Enix ni approuvé par elle.
