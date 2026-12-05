const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Europe/Paris',
});

// Date d'envoi affichée en français, à l'heure de Paris.
function formatDate(date) {
  return dateFormatter.format(date);
}

module.exports = { formatDate };
