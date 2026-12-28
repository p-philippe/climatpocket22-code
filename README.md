# Climat Pocket · Côtes-d’Armor

Un jeu de gestion en français pour téléphone et ordinateur. En six tours, aménage un bassin versant breton pour limiter les inondations, la sécheresse et les îlots de chaleur.

## Jouer en ligne

Le jeu s’ouvre dans le navigateur à l’adresse <https://climatpocket22.vercel.app/>.

## Jouer hors connexion

Télécharge [Climat-Pocket.html](./Climat-Pocket.html) avec le bouton de téléchargement de GitHub, puis ouvre ce fichier dans un navigateur. Les illustrations, les polices et le code du jeu y sont intégrés.

## Règles

La règle complète s’ouvre à tout moment depuis le bouton **Règle du jeu**.

- Consulte le calendrier pour anticiper les six épisodes météo.
- Avec 100 pièces au départ, installe au maximum un aménagement par tour. Tu reçois 10 pièces entre les tours.
- Compare les risques avec et sans l’aménagement. Un emplacement étoilé donne un bonus de 4 points sur l’un des risques. Les arbres ne rafraîchissent vraiment que près des maisons.
- Les arbres et les haies donnent la moitié de leur effet à la plantation, puis le reste à la fin du tour suivant.
- Face à une submersion marine, seule la zone humide de l’estuaire protège.
- Termine le sixième tour avec les trois jauges à 50 % ou moins. Pour deux étoiles, vise 45 % ou moins. Pour trois étoiles, vise 40 % ou moins.
- La coupe donne accès à la partie classique et aux défis **Un été à sec**, **Le bourg en surchauffe**, **Crues d’automne** et **Grandes marées**.

Le navigateur conserve la partie et les records localement quand le stockage est disponible. La carte et les épisodes météo sont fictifs. Les jauges sont des indicateurs de jeu à vocation pédagogique. Les repères « Et en Bretagne ? » viennent des projections de [Météo-France](https://meteofrance.com/changement-climatique/quel-climat-futur-en-bretagne).

## Avis des joueurs

Le bouton **Avis** envoie une note et un commentaire facultatif, sans nom ni adresse. La fonction [api/avis.js](./api/avis.js), hébergée sur Vercel, les enregistre dans un stockage privé. Le site public ne permet pas de les lire.

## Développement

Le dossier [jeu](./jeu) contient la version web en HTML, CSS et JavaScript. Pour la tester sur un serveur local avec Python 3, lance cette commande depuis la racine du dépôt.

```sh
python3 -m http.server 3000 --bind 127.0.0.1 --directory jeu
```

Ouvre ensuite <http://127.0.0.1:3000/>. Pour héberger la version web sur un serveur statique, utilise le contenu de `jeu/`.

Chaque envoi sur la branche `main` lance les tests, puis met à jour la version en ligne avec Vercel.

Pour ménager les 10 Go de l’offre gratuite, Vercel ne construit que `main` (`ignoreCommand` de [vercel.json](./vercel.json)). Pour obtenir l’adresse d’essai d’une branche, écris `[apercu]` dans le message de son dernier commit.

### Tester et produire le fichier autonome

Ces commandes utilisent Node.js, sans dépendance à installer.

```sh
node tests.mjs
node compiler.mjs
```

Modifie les fichiers de `jeu/`, puis relance la compilation pour mettre à jour `Climat-Pocket.html`.

| Fichier | Rôle |
| --- | --- |
| [jeu/model.js](./jeu/model.js) | Scénarios, aménagements, budget et calcul des risques |
| [jeu/game.js](./jeu/game.js) | Carte, interactions, animations, journal et sauvegarde locale |
| [jeu/icons.js](./jeu/icons.js) | Icônes vectorielles et illustrations des aménagements |
| [jeu/style.css](./jeu/style.css) | Affichage sur ordinateur et mobile |
| [jeu/licence.html](./jeu/licence.html) | Licence en français, résumé et texte complet |
| [jeu/assets](./jeu/assets) | Carte, illustrations, polices et licences des polices |
| [tests.mjs](./tests.mjs) | Vérification des scénarios, prévisions, budgets, scores et sauvegardes |
| [tests/page.mjs](./tests/page.mjs) | Partie entière jouée dans un navigateur |
| [compiler.mjs](./compiler.mjs) | Production de la version HTML autonome |

### Licence

Copyright © 2026 p-philippe et contributeurs. Licensed under the EUPL-1.2.

Climat Pocket est un logiciel libre, publié sous la licence publique de l’Union européenne, version 1.2 : [texte officiel](./LICENSE), [texte en français](./jeu/licence.html). Le résumé, les sources et les licences des polices sont dans l’[avis de licence](./AVIS_DE_LICENCE.md).
