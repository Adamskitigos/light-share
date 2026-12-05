const { formatDate } = require('./format');
const { importanceFor } = require('../services/importance');

// Données d'une ligne de liste (boîte de réception, importants) pour l'utilisateur `userId`.
function toListItem(email, userId) {
  return {
    id: String(email._id),
    fromName: email.from ? email.from.name : 'Expéditeur inconnu',
    fromEmail: email.from ? email.from.email : '',
    subject: email.subject,
    sentAtIso: email.sentAt.toISOString(),
    sentAtLabel: formatDate(email.sentAt),
    unread: !email.readBy.some((id) => String(id) === String(userId)),
    tags: email.tags || [],
    important: importanceFor(email, userId).important,
  };
}

module.exports = { toListItem };
