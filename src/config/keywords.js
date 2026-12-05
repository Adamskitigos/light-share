/**
 * Dictionnaire des tags d'importance (Sprint 3) : tag -> mots-clés et sigles.
 * Liste fixée par l'équipe (décision métier). Règles de détection : AC3.1 à AC3.5
 * dans docs/exigences.md.
 *
 * Mots écartés volontairement car trop ambigus : « note » (prendre note),
 * « rendu » (compte rendu), « remise ».
 */
const KEYWORDS = Object.freeze({
  Examen: Object.freeze([
    'examen',
    'partiel',
    'contrôle',
    'contrôle continu',
    'CC',
    'DS',
    'devoir surveillé',
    'épreuve',
    'évaluation',
    'QCM',
    'rattrapage',
    'session 2',
    'seconde session',
    'soutenance',
    'oral',
    'convocation',
    'jury',
  ]),
  Cours: Object.freeze([
    'cours',
    'CM',
    'TD',
    'TP',
    'amphi',
    'salle',
    'séance',
    'emploi du temps',
    'EDT',
    'annulé',
    'annulation',
    'reporté',
    'report',
    'déplacé',
    'changement de salle',
    'distanciel',
    'visio',
  ]),
  Échéance: Object.freeze([
    'date limite',
    'deadline',
    'à rendre',
    'dépôt',
    'à déposer',
    'délai',
    'dernier délai',
    'avant le',
    'inscription',
    'inscriptions pédagogiques',
    'convention de stage',
  ]),
});

module.exports = KEYWORDS;
