/* Moteur de conjugaison et générateur de questions — Je conjugue */
(function (root) {
  'use strict';

  const TENSES = { pres: 'Présent', pc: 'Passé composé', imp: 'Imparfait', fut: 'Futur simple', fp: 'Futur proche' };
  const TENSE_KEYS = ['pres', 'pc', 'imp', 'fut', 'fp'];
  const PRON_LABEL = ['je', 'tu', 'il / elle / on', 'nous', 'vous', 'ils / elles'];
  const VOWEL = /^[aeiouyâàäéèêëîïôöùûüœh]/i;

  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe');

  /* ------------------------------------------------------------------ */
  /* Compléments pour les phrases                                         */
  /* ------------------------------------------------------------------ */
  const ADJ = (ms, fs, mp, fp) => ({ adj: [ms, fs || ms, mp || ms + 's', fp || (fs || ms) + 's'] });
  const ETRE_COMPS = [
    ADJ('content', 'contente'), ADJ('fatigué', 'fatiguée'), ADJ('grand', 'grande'), ADJ('petit', 'petite'),
    ADJ('gentil', 'gentille'), ADJ('heureux', 'heureuse', 'heureux', 'heureuses'), ADJ('prêt', 'prête'),
    ADJ('malade', 'malade'), ADJ('triste', 'triste'), ADJ('timide', 'timide'), ADJ('drôle', 'drôle'),
    ADJ('curieux', 'curieuse', 'curieux', 'curieuses'), ADJ('sage', 'sage'), ADJ('fort', 'forte'),
    ADJ('rapide', 'rapide'), ADJ('surpris', 'surprise', 'surpris', 'surprises'), ADJ('courageux', 'courageuse', 'courageux', 'courageuses'),
    'en retard', 'à l’heure', 'à l’école', 'en classe', 'à la maison', 'au parc', 'en vacances',
    'dans le jardin', 'à Paris', 'au cinéma', 'chez mamie', 'à la piscine', 'en France', 'en Suède', 'dans la cuisine',
    'à la bibliothèque'
  ];
  const IDIOMS = ['faim', 'soif', 'peur', 'chaud', 'froid', 'sommeil', 'raison', 'mal à la tête', 'de la chance', 'besoin d’aide', 'envie de jouer', 'mal au ventre'];
  const AVOIR_COMPS = IDIOMS.concat([
    { age: true },
    'un chien', 'un chat', 'une petite sœur', 'un grand frère', 'deux frères', 'des amis', 'un vélo', 'une bonne idée',
    'un nouveau livre', 'un cadeau', 'cours de français', 'beaucoup de devoirs', 'un ordinateur', 'une bonne note',
    'du temps', 'rendez-vous chez le dentiste', 'un stylo rouge', 'trois crayons', 'une grande maison'
  ]);

  // Chaque mot de temps ne convient qu'à UN temps, sinon une mauvaise réponse pourrait elle aussi être correcte.
  const TIMES = {
    pres: ['maintenant', 'en ce moment'],
    pc: ['hier', 'ce matin', 'samedi dernier', 'hier soir', 'la semaine dernière', 'il y a deux jours'],
    imp: ['autrefois', 'à cette époque', 'quand on était petits'],
    fut: ['demain', 'samedi prochain', 'l’année prochaine', 'dans dix ans', 'un jour', 'plus tard'],
    fp: ['dans cinq minutes', 'tout à l’heure', 'dans un instant', 'bientôt']
  };
  const STATE = ['être', 'avoir', 'savoir', 'connaître', 'vouloir', 'pouvoir', 'devoir', 'aimer', 'adorer', 'détester', 'préférer', 'habiter', 'croire', 'vivre', 'devenir', 'rester', 'comprendre', 'espérer'];
  const PUNCT = ['dire', 'ouvrir', 'fermer', 'lancer', 'saisir', 'perdre', 'mettre', 'gagner', 'arriver', 'entrer', 'tomber', 'atterrir', 'partir', 'sortir', 'descendre', 'monter', 'envoyer', 'jeter', 'offrir', 'donner', 'recevoir', 'trouver', 'démolir', 'choisir', 'finir', 'réussir', 'remplir', 'appeler', 'rentrer', 'réunir', 'acheter', 'vendre', 'commencer'];
  function timesFor(v, t) {
    const st = STATE.indexOf(v.inf) >= 0;
    if (t === 'pres') return st || PUNCT.indexOf(v.inf) >= 0 ? ['maintenant'] : TIMES.pres;
    if (t === 'fp' && st) return ['bientôt', 'demain', 'ce week-end'];
    if (t === 'pc' && ['habiter', 'vivre', 'rester'].indexOf(v.inf) >= 0) return ['l’année dernière', 'pendant deux ans', 'il y a longtemps'];
    return TIMES[t];
  }
  const TEMPORAL = /toute la|tout l’|longtemps|huit heures|jusqu|après une|tôt|tard|peu à peu|souvent|tous les/;
  const SCHOOL = /école|classe|cantine|devoirs|maîtresse|professeur|tableau|bibliothèque|dictée|test|examen|leçon|exposé|concours|cahier/;
  const CONFLICT = { 'La maîtresse': ['maîtresse'], 'Le professeur': ['professeur'], 'Les élèves': ['élève'], 'Mes amis': ['ami', 'copain', 'copine'], 'Mon frère': ['frère'], 'Ma sœur': ['sœur'], 'Mes sœurs': ['sœur'], 'Mon frère et moi': ['frère'], 'Mes cousins': ['cousin'], 'Les filles': ['fille'], 'Les garçons': ['garçon'] };
  function compText(c) { return typeof c === 'string' ? c : (c.adj ? c.adj[0] : ''); }
  function compOk(c, subj, t) {
    const txt = compText(c).toLowerCase();
    if ((CONFLICT[subj.txt] || []).some((k) => txt.indexOf(k) >= 0)) return false;
    if (subj.age === 'o' && SCHOOL.test(txt)) return false;
    if (subj.age === 'a' && /devoirs|cantine|dictée|test$/.test(txt)) return false;
    if (TEMPORAL.test(txt)) return false;
    return true;
  }

  /* ------------------------------------------------------------------ */
  /* Verbes                                                               */
  /* ------------------------------------------------------------------ */
  const VERBS = [];
  const V = {};
  function reg(v) { V[v.inf] = v; VERBS.push(v); return v; }

  reg({ inf: 'être', grp: 'ea', aux: 'avoir', pp: 'été', pres: ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'], imp: 'ét', fut: 'ser', comps: ETRE_COMPS, kind: 'etre' });
  reg({ inf: 'avoir', grp: 'ea', aux: 'avoir', pp: 'eu', pres: ['ai', 'as', 'a', 'avons', 'avez', 'ont'], imp: 'av', fut: 'aur', comps: AVOIR_COMPS, kind: 'avoir' });

  // 1er groupe
  function er(inf, comps, o) {
    o = o || {};
    const base = inf.slice(0, -2);
    let s0 = base, nousStem = base;
    switch (o.type) {
      case 'ger': nousStem = base + 'e'; break;
      case 'cer': nousStem = base.slice(0, -1) + 'ç'; break;
      case 'e_e': { const i = base.lastIndexOf('e'); s0 = base.slice(0, i) + 'è' + base.slice(i + 1); break; }
      case 'e_ee': s0 = base + base.slice(-1); break;
      case 'eacute': { const i = base.lastIndexOf('é'); s0 = base.slice(0, i) + 'è' + base.slice(i + 1); break; }
      case 'yer': s0 = base.slice(0, -1) + 'i'; break;
    }
    const pres = [s0 + 'e', s0 + 'es', s0 + 'e', nousStem + 'ons', base + 'ez', s0 + 'ent'];
    return reg({
      inf, grp: 1, aux: o.etre ? 'etre' : 'avoir', pp: base + 'é', pres, imp: nousStem,
      fut: o.fut || inf, comps, kind: o.type || 'er'
    });
  }
  // 2e groupe
  function ir2(inf, comps) {
    const base = inf.slice(0, -2);
    return reg({
      inf, grp: 2, aux: 'avoir', pp: base + 'i',
      pres: [base + 'is', base + 'is', base + 'it', base + 'issons', base + 'issez', base + 'issent'],
      imp: base + 'iss', fut: inf, comps, kind: 'ir2'
    });
  }
  // 3e groupe
  function g3(inf, pres, pp, fut, imp, comps, o) {
    o = o || {};
    return reg({ inf, grp: 3, aux: o.etre ? 'etre' : 'avoir', pp, pres: pres.split(' '), imp, fut, comps, kind: 'g3' });
  }

  er('parler', ['français', 'anglais', 'suédois', 'avec des amis', 'doucement', 'au téléphone']);
  er('chanter', ['une chanson', 'avec joie', 'une belle chanson', 'à la fête', 'en classe']);
  er('danser', ['toute la soirée', 'à la fête', 'avec joie', 'avec des amis', 'sur la musique']);
  er('regarder', ['la télé', 'un film', 'un dessin animé', 'par la fenêtre', 'le match']);
  er('écouter', ['la radio', 'de la musique', 'la maîtresse', 'une histoire', 'le professeur']);
  er('aimer', ['le chocolat', 'les fraises', 'la musique', 'les animaux', 'lire', 'le sport', 'les chiens']);
  er('jouer', ['au foot', 'au tennis', 'du piano', 'dans la cour', 'avec des amis', 'aux cartes', 'de la guitare']);
  er('manger', ['une pomme', 'du pain', 'une glace', 'des pâtes', 'un gâteau', 'à la cantine', 'du fromage'], { type: 'ger' });
  er('marcher', ['dans la forêt', 'vers l’école', 'lentement', 'sur la plage', 'dans la rue']);
  er('travailler', ['toute la journée', 'à la bibliothèque', 'à l’école', 'dans le jardin', 'avec courage']);
  er('habiter', ['en Suède', 'à Paris', 'dans une grande maison', 'près de l’école', 'dans un appartement', 'en France']);
  er('donner', ['un cadeau', 'la réponse', 'un livre', 'un bonbon', 'un conseil']);
  er('trouver', ['la solution', 'un trésor', 'une clé', 'le livre', 'un stylo', 'le chemin']);
  er('penser', ['aux vacances', 'au week-end', 'à la fête', 'à la réponse', 'à l’été']);
  er('porter', ['un sac', 'un pull', 'des lunettes', 'une robe', 'un chapeau']);
  er('demander', ['l’heure', 'un conseil', 'de l’aide', 'le chemin', 'la permission']);
  er('laver', ['la voiture', 'le chien', 'les assiettes', 'la table', 'les fenêtres']);
  er('cuisiner', ['une soupe', 'des crêpes', 'un bon repas', 'un gâteau', 'des légumes']);
  er('dessiner', ['un chat', 'une maison', 'un portrait', 'un paysage', 'un cœur', 'un dragon']);
  er('nager', ['dans la mer', 'à la piscine', 'très vite', 'dans le lac', 'près du bateau'], { type: 'ger' });
  er('voyager', ['en train', 'en avion', 'en Italie', 'en Espagne', 'avec des amis', 'au Japon'], { type: 'ger' });
  er('ranger', ['la chambre', 'les livres', 'le bureau', 'les jouets', 'le sac', 'la classe'], { type: 'ger' });
  er('commencer', ['le travail', 'un nouveau livre', 'la leçon', 'à lire', 'à chanter', 'le repas', 'à écrire'], { type: 'cer' });
  er('lancer', ['la balle', 'le ballon', 'un défi', 'une fusée', 'le dé'], { type: 'cer' });
  er('acheter', ['du pain', 'un livre', 'un cadeau', 'des bonbons', 'un billet', 'du lait'], { type: 'e_e', fut: 'achèter' });
  er('appeler', ['le médecin', 'un taxi', 'les voisins', 'le dentiste', 'un ami', 'les pompiers'], { type: 'e_ee', fut: 'appeller' });
  er('jeter', ['la bouteille', 'le papier', 'un caillou', 'la balle', 'un vieux sac'], { type: 'e_ee', fut: 'jetter' });
  er('préférer', ['le thé', 'le chocolat chaud', 'la mer', 'l’été', 'les chiens', 'le gâteau', 'l’hiver'], { type: 'eacute', fut: 'préférer' });
  er('espérer', ['gagner', 'une bonne note', 'le beau temps', 'réussir', 'un cadeau', 'de la neige'], { type: 'eacute', fut: 'espérer' });
  er('nettoyer', ['la table', 'la chambre', 'le tableau', 'les vitres', 'la voiture', 'les chaussures'], { type: 'yer', fut: 'nettoier' });
  er('envoyer', ['une lettre', 'un message', 'une carte postale', 'un colis', 'un mail', 'une photo'], { type: 'yer', fut: 'enverr' });
  er('visiter', ['un musée', 'le château', 'la ville', 'un zoo', 'la tour Eiffel', 'un parc']);
  er('inviter', ['des amis', 'les voisins', 'un copain', 'une copine', 'toute la classe']);
  er('préparer', ['le repas', 'un gâteau', 'la valise', 'un exposé', 'le dîner', 'le sac']);
  er('téléphoner', ['à un ami', 'à la maison', 'à un copain', 'au médecin', 'à une amie']);
  er('fermer', ['la porte', 'la fenêtre', 'le livre', 'les yeux', 'le cahier', 'le sac']);
  er('chercher', ['les clés', 'un livre', 'le chat', 'la réponse', 'un stylo']);
  er('gagner', ['le match', 'la partie', 'un prix', 'un jeu', 'la course', 'le concours']);
  er('adorer', ['les crêpes', 'la plage', 'les vacances', 'le chocolat', 'les animaux', 'la musique']);
  er('détester', ['les épinards', 'le froid', 'les devoirs', 'la pluie', 'les araignées', 'le bruit']);
  er('rêver', ['de vacances', 'de neige', 'd’un chat', 'd’une grande maison', 'de voyages']);
  er('arriver', ['à l’école', 'à la gare', 'à la maison', 'en retard', 'à l’heure', 'à Paris'], { etre: true });
  er('rester', ['à la maison', 'chez mamie', 'au lit', 'calme', 'à l’école', 'dans la classe'], { etre: true });
  er('entrer', ['dans la classe', 'dans la maison', 'dans la cuisine', 'dans le magasin', 'dans la salle'], { etre: true });
  er('rentrer', ['à la maison', 'chez mamie', 'à l’école', 'tôt', 'tard'], { etre: true });
  er('monter', ['dans le bus', 'dans la voiture', 'sur la chaise', 'au premier étage', 'dans le train', 'sur le toit'], { etre: true });
  er('tomber', ['dans l’eau', 'par terre', 'de vélo', 'sur la glace', 'dans la neige'], { etre: true });

  // 2e groupe
  ir2('finir', ['les devoirs', 'le repas', 'la leçon', 'le livre', 'le dessin', 'le travail']);
  ir2('choisir', ['un livre', 'un gâteau', 'une couleur', 'un cadeau', 'un film', 'une glace']);
  ir2('grandir', ['vite', 'tout l’été', 'tout doucement', 'dans une grande ville']);
  ir2('réussir', ['le test', 'l’examen', 'la dictée', 'le concours', 'un gâteau']);
  ir2('remplir', ['le verre', 'la bouteille', 'la feuille', 'le seau', 'la tasse', 'le cahier']);
  ir2('réfléchir', ['avant de répondre', 'à la solution', 'longtemps', 'au problème', 'en classe']);
  ir2('obéir', ['à la maîtresse', 'aux règles', 'au professeur', 'à l’adulte']);
  ir2('applaudir', ['le spectacle', 'les artistes', 'très fort', 'le chanteur', 'à la fin']);
  ir2('rougir', ['de honte', 'facilement', 'de plaisir', 'de colère', 'devant la classe']);
  ir2('bâtir', ['une maison', 'un château de sable', 'une cabane', 'un pont', 'une tour']);
  ir2('agir', ['vite', 'avec courage', 'sans réfléchir', 'avec calme', 'sagement']);
  ir2('ralentir', ['dans la rue', 'près de l’école', 'dans le virage', 'peu à peu']);
  ir2('guérir', ['vite', 'complètement', 'de la grippe', 'rapidement']);
  ir2('saisir', ['la balle', 'un stylo', 'la corde', 'l’occasion', 'une chance', 'le ballon']);
  ir2('nourrir', ['le chat', 'les oiseaux', 'le chien', 'les poissons', 'le bébé', 'les poules']);
  ir2('atterrir', ['à Paris', 'à l’heure', 'sur la piste', 'en douceur', 'à Stockholm']);
  ir2('réunir', ['la famille', 'les amis', 'toute la classe', 'les élèves', 'les voisins']);
  ir2('vieillir', ['vite', 'sereinement', 'tranquillement', 'doucement']);
  ir2('démolir', ['un mur', 'la vieille maison', 'le château de sable', 'un vieux bâtiment', 'la cabane']);

  // 3e groupe
  g3('aller', 'vais vas va allons allez vont', 'allé', 'ir', 'all', ['à l’école', 'au parc', 'à la piscine', 'chez mamie', 'au cinéma', 'à Paris', 'en vacances', 'au marché'], { etre: true });
  g3('faire', 'fais fais fait faisons faites font', 'fait', 'fer', 'fais', ['du sport', 'les devoirs', 'un gâteau', 'du vélo', 'la vaisselle', 'une promenade', 'du dessin', 'la cuisine']);
  g3('dire', 'dis dis dit disons dites disent', 'dit', 'dir', 'dis', ['bonjour', 'la vérité', 'merci', 'une blague', 'au revoir', 'un secret']);
  g3('prendre', 'prends prends prend prenons prenez prennent', 'pris', 'prendr', 'pren', ['le bus', 'le train', 'un livre', 'une douche', 'le petit déjeuner', 'un stylo']);
  g3('venir', 'viens viens vient venons venez viennent', 'venu', 'viendr', 'ven', ['à la fête', 'à l’école', 'à pied', 'avec un ami', 'au cinéma', 'en vélo'], { etre: true });
  g3('pouvoir', 'peux peux peut pouvons pouvez peuvent', 'pu', 'pourr', 'pouv', ['venir', 'sortir', 'jouer dehors', 'nager', 'aider', 'partir']);
  g3('vouloir', 'veux veux veut voulons voulez veulent', 'voulu', 'voudr', 'voul', ['un gâteau', 'jouer', 'un chien', 'de l’eau', 'partir', 'une glace', 'dormir']);
  g3('voir', 'vois vois voit voyons voyez voient', 'vu', 'verr', 'voy', ['un film', 'un ami', 'la mer', 'un oiseau', 'les étoiles', 'un arc-en-ciel']);
  g3('savoir', 'sais sais sait savons savez savent', 'su', 'saur', 'sav', ['nager', 'la réponse', 'la leçon', 'lire', 'jouer du piano', 'la vérité', 'faire du vélo']);
  g3('devoir', 'dois dois doit devons devez doivent', 'dû', 'devr', 'dev', ['partir', 'travailler', 'ranger la chambre', 'faire les devoirs', 'manger des légumes', 'attendre']);
  g3('mettre', 'mets mets met mettons mettez mettent', 'mis', 'mettr', 'mett', ['la table', 'un pull', 'la musique', 'un manteau', 'les chaussures', 'le livre sur la table']);
  g3('partir', 'pars pars part partons partez partent', 'parti', 'partir', 'part', ['en vacances', 'à l’école', 'de la maison', 'tôt', 'à la montagne', 'en voyage'], { etre: true });
  g3('sortir', 'sors sors sort sortons sortez sortent', 'sorti', 'sortir', 'sort', ['de la classe', 'de la maison', 'avec des amis', 'du cinéma', 'de l’école', 'tôt'], { etre: true });
  g3('dormir', 'dors dors dort dormons dormez dorment', 'dormi', 'dormir', 'dorm', ['longtemps', 'tard', 'dans le lit', 'huit heures', 'jusqu’à midi', 'chez mamie']);
  g3('lire', 'lis lis lit lisons lisez lisent', 'lu', 'lir', 'lis', ['un livre', 'une histoire', 'le journal', 'une bande dessinée', 'un poème', 'à voix haute']);
  g3('écrire', 'écris écris écrit écrivons écrivez écrivent', 'écrit', 'écrir', 'écriv', ['une lettre', 'une histoire', 'un mot', 'un message', 'une carte', 'au tableau']);
  g3('boire', 'bois bois boit buvons buvez boivent', 'bu', 'boir', 'buv', ['de l’eau', 'du lait', 'un jus de fruit', 'du chocolat chaud', 'du thé']);
  g3('courir', 'cours cours court courons courez courent', 'couru', 'courr', 'cour', ['dans le jardin', 'vite', 'dans la cour', 'après le chat', 'au parc']);
  g3('ouvrir', 'ouvre ouvres ouvre ouvrons ouvrez ouvrent', 'ouvert', 'ouvrir', 'ouvr', ['la porte', 'la fenêtre', 'le cahier', 'le cadeau', 'un livre', 'la boîte']);
  g3('offrir', 'offre offres offre offrons offrez offrent', 'offert', 'offrir', 'offr', ['un cadeau', 'des fleurs', 'un livre', 'un jouet', 'une peluche']);
  g3('comprendre', 'comprends comprends comprend comprenons comprenez comprennent', 'compris', 'comprendr', 'compren', ['la leçon', 'la question', 'l’exercice', 'l’histoire', 'le problème', 'la règle']);
  g3('apprendre', 'apprends apprends apprend apprenons apprenez apprennent', 'appris', 'apprendr', 'appren', ['le français', 'la poésie', 'une chanson', 'à nager', 'à lire', 'les verbes']);
  g3('connaître', 'connais connais connaît connaissons connaissez connaissent', 'connu', 'connaîtr', 'connaiss', ['la réponse', 'cette chanson', 'ce garçon', 'la ville', 'cette histoire', 'le chemin']);
  g3('croire', 'crois crois croit croyons croyez croient', 'cru', 'croir', 'croy', ['cette histoire', 'au Père Noël', 'aux contes de fées', 'la vérité']);
  g3('vivre', 'vis vis vit vivons vivez vivent', 'vécu', 'vivr', 'viv', ['en Suède', 'à la campagne', 'en France', 'dans une grande ville', 'près de la mer', 'à la montagne']);
  g3('attendre', 'attends attends attend attendons attendez attendent', 'attendu', 'attendr', 'attend', ['le bus', 'le train', 'un ami', 'la réponse', 'les vacances', 'le facteur']);
  g3('entendre', 'entends entends entend entendons entendez entendent', 'entendu', 'entendr', 'entend', ['un bruit', 'la musique', 'un oiseau', 'la sonnerie', 'le tonnerre', 'une voix']);
  g3('répondre', 'réponds réponds répond répondons répondez répondent', 'répondu', 'répondr', 'répond', ['à la question', 'au téléphone', 'au professeur', 'à la lettre', 'à l’invitation', 'à un ami']);
  g3('vendre', 'vends vends vend vendons vendez vendent', 'vendu', 'vendr', 'vend', ['des fleurs', 'des gâteaux', 'un vélo', 'des légumes', 'de vieux livres', 'des jouets']);
  g3('perdre', 'perds perds perd perdons perdez perdent', 'perdu', 'perdr', 'perd', ['les clés', 'le match', 'un stylo', 'le ballon', 'la partie', 'un gant']);
  g3('descendre', 'descends descends descend descendons descendez descendent', 'descendu', 'descendr', 'descend', ['de l’arbre', 'du bus', 'de la montagne', 'au sous-sol', 'du train', 'de la chaise'], { etre: true });
  g3('recevoir', 'reçois reçois reçoit recevons recevez reçoivent', 'reçu', 'recevr', 'recev', ['un cadeau', 'une lettre', 'un message', 'un colis', 'un prix', 'des fleurs']);
  g3('tenir', 'tiens tiens tient tenons tenez tiennent', 'tenu', 'tiendr', 'ten', ['la main', 'la porte', 'un livre', 'la corde', 'le ballon', 'le parapluie']);
  g3('devenir', 'deviens deviens devient devenons devenez deviennent', 'devenu', 'deviendr', 'deven',
    [ADJ('grand', 'grande'), ADJ('fort', 'forte'), ADJ('rouge', 'rouge'), ADJ('sage', 'sage'), ADJ('célèbre', 'célèbre')], { etre: true });
  g3('revenir', 'reviens reviens revient revenons revenez reviennent', 'revenu', 'reviendr', 'reven', ['à la maison', 'de l’école', 'de vacances', 'bientôt', 'à l’heure', 'de Paris'], { etre: true });

  /* ------------------------------------------------------------------ */
  /* Conjugaison                                                          */
  /* ------------------------------------------------------------------ */
  function ppAgree(v, gn) {
    let pp = v.pp;
    if (v.aux === 'etre') {
      if (gn && gn.g === 'f') pp += 'e';
      if (gn && gn.n === 'p') pp += 's';
    }
    return pp;
  }
  function form(v, t, p, gn) {
    gn = gn || { g: 'm', n: p >= 3 ? 'p' : 's' };
    switch (t) {
      case 'pres': return v.pres[p];
      case 'imp': {
        let s = v.imp;
        if (p === 3 || p === 4) {
          if (s.endsWith('ç')) s = s.slice(0, -1) + 'c';
          else if (/ge$/.test(s)) s = s.slice(0, -1);
        }
        return s + ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'][p];
      }
      case 'fut': return v.fut + ['ai', 'as', 'a', 'ons', 'ez', 'ont'][p];
      case 'pc': return (v.aux === 'etre' ? V['être'] : V['avoir']).pres[p] + ' ' + ppAgree(v, gn);
      case 'fp': return V['aller'].pres[p] + ' ' + v.inf;
    }
    throw new Error('temps inconnu ' + t);
  }
  const PRONS = ['je', 'tu', 'il', 'nous', 'vous', 'ils'];
  function withPron(p, f, pron) {
    if (p === 0) return VOWEL.test(f) ? 'j’' + f : 'je ' + f;
    return (pron || ['je', 'tu', 'il', 'nous', 'vous', 'ils'][p]) + ' ' + f;
  }
  const needsGender = (v, t) => t === 'pc' && v.aux === 'etre';

  // Lignes pour un tableau à remplir (réponses sans ambiguïté)
  function tableRows(v, t) {
    if (needsGender(v, t)) {
      return [
        { p: 2, label: 'il', gn: { g: 'm', n: 's' }, pron: 'il' },
        { p: 2, label: 'elle', gn: { g: 'f', n: 's' }, pron: 'elle' },
        { p: 5, label: 'ils', gn: { g: 'm', n: 'p' }, pron: 'ils' },
        { p: 5, label: 'elles', gn: { g: 'f', n: 'p' }, pron: 'elles' }
      ].map((r) => Object.assign(r, { answer: form(v, t, r.p, r.gn) }));
    }
    const labels = ['je', 'tu', 'il / elle / on', 'nous', 'vous', 'ils / elles'];
    return [0, 1, 2, 3, 4, 5].map((p) => ({ p, label: labels[p], gn: null, pron: PRONS[p], answer: form(v, t, p) }));
  }
  // Lignes pour l'affichage (aide-mémoire)
  function refRows(v, t) {
    if (needsGender(v, t)) {
      const aux = V['être'].pres;
      const m = v.pp, f = v.pp + 'e';
      return [
        { p: 0, text: 'je ' + aux[0] + ' ' + m + '(e)' },
        { p: 1, text: 'tu ' + aux[1] + ' ' + m + '(e)' },
        { p: 2, text: 'il ' + aux[2] + ' ' + m },
        { p: 2, text: 'elle ' + aux[2] + ' ' + f },
        { p: 3, text: 'nous ' + aux[3] + ' ' + m + '(e)s' },
        { p: 4, text: 'vous ' + aux[4] + ' ' + m + '(e)(s)' },
        { p: 5, text: 'ils ' + aux[5] + ' ' + m + 's' },
        { p: 5, text: 'elles ' + aux[5] + ' ' + f + 's' }
      ];
    }
    const labels = ['je', 'tu', 'il / elle / on', 'nous', 'vous', 'ils / elles'];
    return [0, 1, 2, 3, 4, 5].map((p) => {
      const f = form(v, t, p);
      return { p, text: p === 0 ? withPron(0, f) : labels[p] + ' ' + f };
    });
  }

  /* ------------------------------------------------------------------ */
  /* Sujets                                                               */
  /* ------------------------------------------------------------------ */
  const NAMED = {
    2: [
      { txt: 'Léa', pron: 'elle', g: 'f', n: 's', age: 'k' }, { txt: 'Hugo', pron: 'il', g: 'm', n: 's', age: 'k' },
      { txt: 'Emma', pron: 'elle', g: 'f', n: 's', age: 'k' }, { txt: 'Lucas', pron: 'il', g: 'm', n: 's', age: 'k' },
      { txt: 'Zoé', pron: 'elle', g: 'f', n: 's', age: 'k' }, { txt: 'Tom', pron: 'il', g: 'm', n: 's', age: 'k' },
      { txt: 'Alexia', pron: 'elle', g: 'f', n: 's', age: 'k' }, { txt: 'Mon frère', pron: 'il', g: 'm', n: 's', age: 'k' },
      { txt: 'Ma sœur', pron: 'elle', g: 'f', n: 's', age: 'k' }, { txt: 'Maman', pron: 'elle', g: 'f', n: 's', age: 'a' },
      { txt: 'Papa', pron: 'il', g: 'm', n: 's', age: 'a' }, { txt: 'Mamie', pron: 'elle', g: 'f', n: 's', age: 'o' },
      { txt: 'Papi', pron: 'il', g: 'm', n: 's', age: 'o' }, { txt: 'Le professeur', pron: 'il', g: 'm', n: 's', age: 'a' },
      { txt: 'La maîtresse', pron: 'elle', g: 'f', n: 's', age: 'a' }
    ],
    3: [
      { txt: 'Léa et moi', pron: 'nous', g: 'f', n: 'p', age: 'k' }, { txt: 'Hugo et moi', pron: 'nous', g: 'm', n: 'p', age: 'k' },
      { txt: 'Mon frère et moi', pron: 'nous', g: 'm', n: 'p', age: 'k' }, { txt: 'Emma et moi', pron: 'nous', g: 'f', n: 'p', age: 'k' }
    ],
    4: [
      { txt: 'Léa et toi', pron: 'vous', g: 'f', n: 'p', age: 'k' }, { txt: 'Tom et toi', pron: 'vous', g: 'm', n: 'p', age: 'k' },
      { txt: 'Emma et toi', pron: 'vous', g: 'f', n: 'p', age: 'k' }
    ],
    5: [
      { txt: 'Mes parents', pron: 'ils', g: 'm', n: 'p', age: 'a' }, { txt: 'Mes amis', pron: 'ils', g: 'm', n: 'p', age: 'k' },
      { txt: 'Les élèves', pron: 'ils', g: 'm', n: 'p', age: 'k' }, { txt: 'Léa et Hugo', pron: 'ils', g: 'm', n: 'p', age: 'k' },
      { txt: 'Léa et Emma', pron: 'elles', g: 'f', n: 'p', age: 'k' }, { txt: 'Mes sœurs', pron: 'elles', g: 'f', n: 'p', age: 'k' },
      { txt: 'Les filles', pron: 'elles', g: 'f', n: 'p', age: 'k' }, { txt: 'Les garçons', pron: 'ils', g: 'm', n: 'p', age: 'k' },
      { txt: 'Mes cousins', pron: 'ils', g: 'm', n: 'p', age: 'k' }
    ]
  };
  function pronounSubject(p, explicitGender) {
    const g = Math.random() < 0.5 ? 'm' : 'f';
    switch (p) {
      case 0: return { txt: 'je', pron: 'je', p, g, n: 's', age: 'k' };
      case 1: return { txt: 'tu', pron: 'tu', p, g, n: 's', age: 'k' };
      case 2: {
        const c = explicitGender ? pick(['il', 'elle']) : pick(['il', 'elle', 'on']);
        return { txt: c, pron: c, p, g: c === 'elle' ? 'f' : 'm', n: 's', age: 'k' };
      }
      case 3: return { txt: 'nous', pron: 'nous', p, g, n: 'p', age: 'k' };
      case 4: return { txt: 'vous', pron: 'vous', p, g, n: 'p', age: 'k' };
      case 5: {
        const c = pick(['ils', 'elles']);
        return { txt: c, pron: c, p, g: c === 'elles' ? 'f' : 'm', n: 'p', age: 'k' };
      }
    }
  }
  function pickSubject(p, named, explicitGender) {
    if (named && NAMED[p]) return Object.assign({ p }, pick(NAMED[p]));
    return pronounSubject(p, explicitGender);
  }
  function subjectPart(subj, f, forceNoElision) {
    // « je » + voyelle → j'
    if (subj.p === 0) return forceNoElision || !VOWEL.test(f) ? 'je ' + f : 'j’' + f;
    return subj.txt + ' ' + f;
  }

  /* ------------------------------------------------------------------ */
  /* Compléments                                                          */
  /* ------------------------------------------------------------------ */
  function resolveComp(c, subj) {
    if (typeof c === 'string') return c;
    if (c.adj) {
      const idx = (subj.n === 'p' ? 2 : 0) + (subj.g === 'f' ? 1 : 0);
      const w = c.adj[idx];
      return (Math.random() < 0.3 ? 'très ' : '') + w;
    }
    if (c.age) {
      const r = subj.age === 'o' ? [66, 82] : subj.age === 'a' ? [34, 52] : [7, 14];
      return rint(r[0], r[1]) + ' ans';
    }
    return '';
  }
  const compKey = (c) => (typeof c === 'string' ? c : c.adj ? 'adj:' + c.adj[0] : 'age');

  /* ------------------------------------------------------------------ */
  /* Mauvaises réponses et explications                                   */
  /* ------------------------------------------------------------------ */
  function stripPron(s) {
    return s.replace(/^j'\s*/i, '').replace(/^(je|tu|ils|elles|il|elle|on|nous|vous)\s+/i, '');
  }
  function norm(s) {
    return s.toLowerCase().replace(/[’‘`´]/g, '\'').replace(/\s+/g, ' ').trim().replace(/[.!?]+$/, '');
  }

  function candidates(v, t, p, subj) {
    const out = [];
    const correct = form(v, t, p, subj);
    const add = (s, w, why) => {
      if (!s || s === correct || out.some((c) => c.s === s)) return;
      out.push({ s, w, why });
    };
    const pn = (q) => (q === 2 ? 'il / elle' : q === 5 ? 'ils / elles' : PRON_LABEL[q]);
    if (v.inf === 'être' || v.inf === 'avoir') {
      const o = v.inf === 'être' ? V['avoir'] : V['être'];
      add(form(o, t, p, subj), 0, 'confus');
    }
    if (t === 'pc') {
      const other = v.aux === 'etre' ? V['avoir'] : V['être'];
      add(other.pres[p] + ' ' + ppAgree(v, subj), 1, 'aux');
      if (v.aux === 'etre') {
        const flip = Object.assign({}, subj, { g: subj.g === 'f' ? 'm' : 'f' });
        add(form(v, t, p, flip), 1, 'accord');
        if (subj.n === 's') add(form(v, t, p, Object.assign({}, subj, { n: 'p' })).replace(/s$/, '') + 's', 2, 'accord');
      }
      add(v.pp, 1, 'pp');
    }
    if (t === 'pres' || t === 'imp') add(v.inf, 1, 'inf');
    if (t === 'pres' && (v.kind === 'ger' || v.kind === 'cer')) add(v.inf.slice(0, -2) + 'ons', 1, 'orth');
    for (let q = 0; q < 6; q++) {
      if (q === p) continue;
      const gq = Object.assign({}, subj, { n: q >= 3 ? 'p' : 's' });
      add(form(v, t, q, gq), 2, 'pers:' + q);
    }
    ['pres', 'imp', 'fut', 'pc'].forEach((t2) => {
      if (t2 === t || t === 'fp') return;
      if (t2 === 'pc' && v.aux === 'etre') return;
      // paires où la mauvaise réponse serait aussi une phrase correcte : on les évite
      if ((t === 'pc' && t2 === 'imp') || (t === 'imp' && t2 === 'pc') || (t === 'fut' && t2 === 'pres')) return;
      add(form(v, t2, p, subj), 3, 'temps:' + t2);
    });
    return out;
  }
  function chooseDistractors(v, t, p, subj, k) {
    const c = candidates(v, t, p, subj);
    const byW = [0, 1, 2, 3].map((w) => shuffle(c.filter((x) => x.w === w)));
    const chosen = [];
    byW[0].slice(0, 1).forEach((x) => chosen.push(x));
    // priorité : confusion (0) > aux/inf (1) > autres personnes (2) > temps (3)
    const pool = byW[1].slice(0, 1).concat(shuffle(byW[2]), byW[1].slice(1), byW[3].slice(0, 1));
    pool.forEach((x) => { if (chosen.length < k && !chosen.includes(x)) chosen.push(x); });
    return chosen.slice(0, k);
  }

  function explainWrong(v, t, p, subj, rawInput) {
    const input = stripPron(norm(rawInput));
    if (!input) return '';
    const pn = (q) => (q === 2 ? '«il / elle / on»' : q === 5 ? '«ils / elles»' : '«' + PRON_LABEL[q] + '»');
    const correct = form(v, t, p, subj);
    if (input === correct) return '';
    if (v.inf === 'être' || v.inf === 'avoir') {
      const o = v.inf === 'être' ? V['avoir'] : V['être'];
      if (input === form(o, t, p, subj)) {
        return 'Attention : « ' + input + ' » vient du verbe ' + o.inf + '. Ici il faut le verbe ' + v.inf + '.';
      }
    }
    if (t === 'pc') {
      const other = v.aux === 'etre' ? V['avoir'] : V['être'];
      if (input === other.pres[p] + ' ' + ppAgree(v, subj)) {
        return 'Avec le verbe « ' + v.inf + ' » au passé composé, on utilise l’auxiliaire ' + (v.aux === 'etre' ? 'être' : 'avoir') + '.';
      }
      if (v.aux === 'etre' && fold(input) === fold(correct)) return 'Avec être, le participe passé s’accorde : féminin (+e) et pluriel (+s).';
      if (input === v.pp) return 'Il manque l’auxiliaire : avoir ou être, puis le participe passé.';
    }
    for (let q = 0; q < 6; q++) {
      if (q === p) continue;
      const gq = Object.assign({}, subj, { n: q >= 3 ? 'p' : 's' });
      if (input === form(v, t, q, gq)) return '« ' + input + ' » va avec ' + pn(q) + ', pas avec ' + pn(p) + '.';
    }
    for (const t2 of TENSE_KEYS) {
      if (t2 === t) continue;
      if (t2 === 'pc' && v.aux === 'etre') continue;
      if (input === form(v, t2, p, subj)) return '« ' + input + ' » est au ' + TENSES[t2].toLowerCase() + ', mais ici on veut le ' + TENSES[t].toLowerCase() + '.';
    }
    if (input === v.inf) return 'C’est l’infinitif. Il faut conjuguer le verbe.';
    if (fold(input) === fold(correct)) return 'Presque ! Vérifie les accents.';
    return '';
  }

  /* ------------------------------------------------------------------ */
  /* Astuces                                                              */
  /* ------------------------------------------------------------------ */
  function ruleTip(v, t, comp) {
    const tips = [];
    if (comp && v.inf === 'avoir' && IDIOMS.indexOf(comp) >= 0) {
      tips.push('En français, on dit « avoir ' + comp.replace(/^de la /, '').replace(/^besoin d’aide$/, 'besoin') + ' », pas « être ». Avec avoir : faim, soif, peur, chaud, froid, sommeil… et l’âge.');
    } else if (comp && v.inf === 'avoir' && /ans$/.test(comp)) {
      tips.push('On dit « j’ai 12 ans » : en français, on a un âge, on ne « l’est » pas.');
    } else if (v.inf === 'être') {
      tips.push('Avec être, on dit comment on est (content, grand) ou où on est (à l’école).');
    } else if (v.inf === 'avoir') {
      tips.push('Avec avoir, on dit ce qu’on a : un chien, des amis, 10 ans, faim, peur…');
    }
    if (t === 'pres') {
      if (v.grp === 1) tips.push('Verbes en -er : -e, -es, -e, -ons, -ez, -ent.');
      if (v.grp === 2) tips.push('2e groupe (finir) : -is, -is, -it, -issons, -issez, -issent.');
      if (v.grp === 3) tips.push('3e groupe : verbes irréguliers, il faut les apprendre par cœur.');
      if (v.kind === 'ger') tips.push('Pour « nous » : on garde le e (nous ' + v.pres[3] + ') pour que le g reste doux.');
      if (v.kind === 'cer') tips.push('Pour « nous » : le ç (nous ' + v.pres[3] + ') garde le son « s ».');
      if (v.kind === 'yer') tips.push('Verbes en -yer : le y devient i (je ' + v.pres[0] + ') sauf pour nous et vous.');
      if (v.kind === 'e_e') tips.push('Devant un e muet, le e devient è (j’' + v.pres[0] + ').');
      if (v.kind === 'e_ee') tips.push('On double la consonne (j’' + v.pres[0] + ') sauf pour nous et vous.');
      if (v.kind === 'eacute') tips.push('Devant un e muet, é devient è (je ' + v.pres[0] + ').');
    }
    if (t === 'pc') {
      tips.push('Passé composé = avoir (ou être) au présent + participe passé.');
      if (v.aux === 'etre') tips.push('« ' + v.inf + ' » se conjugue avec être : on accorde le participe passé.');
    }
    if (t === 'imp') tips.push('Imparfait : radical de « nous » + -ais, -ais, -ait, -ions, -iez, -aient.');
    if (t === 'fut') tips.push('Futur : infinitif (ou radical irrégulier) + -ai, -as, -a, -ons, -ez, -ont.');
    if (t === 'fp') tips.push('Futur proche = aller (au présent) + infinitif.');
    return tips;
  }

  /* ------------------------------------------------------------------ */
  /* Questions                                                            */
  /* ------------------------------------------------------------------ */
  const GROUP_POOLS = {
    ea: () => [V['être'], V['avoir']],
    etre: () => [V['être']],
    avoir: () => [V['avoir']],
    1: () => VERBS.filter((v) => v.grp === 1),
    2: () => VERBS.filter((v) => v.grp === 2),
    3: () => VERBS.filter((v) => v.grp === 3),
    all: () => VERBS.slice()
  };
  function poolFor(group, verb) {
    if (verb && V[verb]) return [V[verb]];
    if (group === 'all') {
      // plus de poids pour être / avoir
      const r = Math.random();
      const g = r < 0.28 ? 'ea' : r < 0.55 ? 1 : r < 0.7 ? 2 : 3;
      return GROUP_POOLS[g]();
    }
    return (GROUP_POOLS[group] || GROUP_POOLS.ea)();
  }
  function pickTense(tense) {
    if (tense && tense !== 'mix') return tense;
    const r = Math.random();
    return r < 0.35 ? 'pres' : r < 0.55 ? 'pc' : r < 0.72 ? 'imp' : r < 0.87 ? 'fut' : 'fp';
  }

  function makeSentence(v, t, subj, forced) {
    let compDef = forced && forced.comp ? forced.comp : null;
    for (let i = 0; !compDef && i < 25; i++) { const c = pick(v.comps); if (compOk(c, subj, t)) compDef = c; }
    if (!compDef) compDef = v.comps.find((c) => compOk(c, subj, t)) || pick(v.comps);
    const comp = resolveComp(compDef, subj);
    const time = pick(timesFor(v, t)); // toujours un repère de temps : il lève l'ambiguïté
    return { compDef, comp, time };
  }

  function buildQuestion(opts, forced) {
    opts = opts || {};
    let style = opts.style || 'choose';
    if (style === 'mix') style = pick(['choose', 'write', 'phrase', 'phrase', 'table']);
    const v = forced && forced.v ? V[forced.v] : pick(poolFor(opts.group, opts.verb));
    let t = forced && forced.t ? forced.t : pickTense(opts.tense);

    if (style === 'table') return buildTable(v, t);

    const eg = needsGender(v, t);
    let p;
    if (forced && forced.p != null && !(eg && forced.p !== 2 && forced.p !== 5)) p = forced.p;
    else p = eg ? pick([2, 5]) : pick([0, 1, 2, 3, 4, 5]);

    // variante
    let mode, variant;
    if (style === 'choose') { mode = 'mc'; variant = Math.random() < 0.7 ? 'bare' : 'sentence'; }
    else if (style === 'write') { mode = 'type'; variant = Math.random() < 0.5 ? 'bare' : 'sentence'; }
    else {
      const r = Math.random();
      if (r < 0.4) { mode = 'mc'; variant = 'sentence'; }
      else if (r < 0.7) { mode = 'type'; variant = 'sentence'; }
      else { mode = 'mc'; variant = 'sentpick'; }
      if (mode === 'mc' && variant === 'sentence' && v.grp === 'ea' && Math.random() < 0.6) variant = 'hidden';
    }

    const sentenceLike = variant !== 'bare';
    const subj = pickSubject(p, sentenceLike && Math.random() < 0.6, eg);
    const answer = form(v, t, p, subj);
    const tenseLabel = TENSES[t];
    const q = { style, mode, variant, v: v.inf, t, p, tenseLabel, hint: v.inf, grp: v.grp };
    q.subj = subj;
    q.answer = answer;
    q.subjShown = subj.txt;

    if (variant === 'bare') {
      q.before = subj.txt; q.after = '';
      q.full = subjectPart(subj, answer);
      q.comp = '';
      q.key = [v.inf, t, p, subj.txt, mode, 'bare'].join('|');
    } else {
      const s = makeSentence(v, t, subj, null);
      q.comp = s.comp;
      q.compKey = compKey(s.compDef);
      const tail = [s.comp, s.time].filter(Boolean).join(' ');
      q.before = cap(subj.txt);
      q.after = tail ? tail + '.' : '.';
      q.full = cap(subjectPart(subj, answer)) + (tail ? ' ' + tail : '') + '.';
      q.key = [v.inf, t, p, subj.txt, q.compKey, mode, variant].join('|');
      if (variant === 'hidden') q.hint = '';
    }

    if (mode === 'mc') {
      if (variant === 'sentpick') {
        q.instr = 'Quelle phrase est correcte ?';
        const ds = chooseDistractors(v, t, p, subj, 3);
        const rest = q.full.slice(cap(subjectPart(subj, answer)).length); // " complément."
        const opts2 = [{ text: q.full, ok: true }];
        ds.forEach((d) => opts2.push({ text: cap(subjectPart(subj, d.s)) + rest, ok: false, why: explainWrong(v, t, p, subj, d.s) }));
        // faute d'élision « Je ai »
        if (subj.p === 0 && VOWEL.test(answer)) {
          const bad = cap('je ' + answer) + rest;
          if (!opts2.some((o) => o.text === bad)) {
            opts2.splice(1 + Math.floor(Math.random() * 2), 1, { text: bad, ok: false, why: 'Devant une voyelle ou un h muet, « je » devient « j\u2019 » : ' + subjectPart(subj, answer) + '.' });
          }
        }
        q.options = shuffle(opts2.slice(0, 4));
        q.hint = '';
        q.before = ''; q.after = '';
      } else {
        q.instr = variant === 'hidden' ? 'Être ou avoir ? Choisis le bon mot.' : 'Choisis la bonne forme du verbe.';
        const ds = chooseDistractors(v, t, p, subj, 3);
        q.options = shuffle([{ text: answer, ok: true }].concat(ds.map((d) => ({ text: d.s, ok: false }))));
      }
      if (q.options.length < 3) return buildQuestion(opts, forced);
    } else {
      q.instr = 'Écris la bonne forme du verbe.';
    }
    if (variant === 'sentence' || variant === 'hidden') {
      q.ruleComp = typeof q.comp === 'string' ? q.comp : '';
    }
    if (q.mode === 'mc' && variant !== 'sentpick') q.options.forEach((o) => { o.why = o.ok ? '' : explainWrong(v, t, p, subj, o.text); });
    return q;
  }

  function buildTable(v, t) {
    const rows = tableRows(v, t);
    return {
      style: 'table', mode: 'table', variant: 'table', v: v.inf, t, grp: v.grp, tenseLabel: TENSES[t], hint: v.inf,
      instr: 'Conjugue le verbe à toutes les personnes.',
      rows, key: [v.inf, t, 'table'].join('|')
    };
  }

  /* Correction d'une réponse écrite */
  function checkTyped(expected, input, p) {
    const e = norm(expected);
    const raw = norm(input);
    if (!raw) return { ok: false, empty: true };
    const cands = [raw, stripPron(raw)];
    if (cands.some((c) => c === e)) return { ok: true };
    if (cands.some((c) => fold(c) === fold(e))) return { ok: false, almost: true };
    return { ok: false };
  }

  /* Combien de questions différentes ? */
  function countVariants() {
    let total = 0;
    VERBS.forEach((v) => {
      const comps = v.comps.length;
      TENSE_KEYS.forEach((t) => {
        const eg = needsGender(v, t);
        // personnes × sujets (pronom ou nom) × compléments × marqueur de temps (6 versions)
        const subjects = eg ? 4 + 15 + 9 : 6 + 15 + 4 + 3 + 9;
        total += subjects * comps * 6;
        // formes seules + tableaux
        total += eg ? 4 : 6;
        total += 1;
      });
    });
    return total;
  }

  const api = {
    TENSES, TENSE_KEYS, PRON_LABEL, VERBS, V, form, withPron, tableRows, refRows, buildQuestion, checkTyped, explainWrong,
    ruleTip, norm, stripPron, fold, needsGender, countVariants, subjectPart, cap, ppAgree
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FR = api;
})(typeof window !== 'undefined' ? window : globalThis);
