# Je conjugue

A web app that helps a French learner practise verbs: être and avoir first, then 1st, 2nd and 3rd group verbs, in five tenses (présent, passé composé, imparfait, futur simple, futur proche).

Works on iPhone, iPad and desktop. The interface is in French. Progress is stored in the browser (localStorage).

## Exercises
- **Choisis**: multiple choice
- **Écris**: type the answer (accent keys included)
- **Phrases**: fill the blank, "être ou avoir ?", pick the correct sentence
- **Tableau**: conjugate all persons
- **Mélange**: all of the above

Questions are generated from verb data and sentence templates, so there are well over 100,000 different ones. Wrong answers get a specific explanation.

## Run it
Open `index.html` in a browser. It is a single self-contained file (fonts load from Google Fonts when online).

To host it free: GitHub repo Settings, Pages, deploy from the `main` branch, root folder.

## Develop
Source is in `src/`. After editing, rebuild the single file:

```
node build.js
```

Check the conjugation engine (60,000 generated questions):

```
node src/test.js
```
