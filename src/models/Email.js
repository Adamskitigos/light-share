const mongoose = require('mongoose');
const KEYWORDS = require('../config/keywords');

const { ObjectId } = mongoose.Schema.Types;

const emailSchema = new mongoose.Schema(
  {
    from: {
      type: ObjectId,
      ref: 'User',
      required: true,
    },
    to: {
      type: [{ type: ObjectId, ref: 'User' }],
      validate: {
        validator: (list) => Array.isArray(list) && list.length > 0,
        message: 'Un email doit avoir au moins un destinataire.',
      },
    },
    // Objet facultatif : un email sans objet est accepté (D2.5).
    subject: {
      type: String,
      default: '',
      trim: true,
    },
    body: {
      type: String,
      required: true,
    },
    sentAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    readBy: {
      type: [{ type: ObjectId, ref: 'User' }],
      default: [],
    },
    // Tags détectés par mots-clés à l'enregistrement (Sprint 3, detectTags).
    tags: {
      type: [{ type: String, enum: Object.keys(KEYWORDS) }],
      default: [],
    },
    // Important d'après les tags (R5) : identique pour tous les destinataires.
    isImportant: {
      type: Boolean,
      default: false,
    },
    // Choix d'un destinataire, prioritaire sur les tags pour lui seul (POST /emails/:id/importance).
    importanceOverrides: {
      type: [
        {
          _id: false,
          user: { type: ObjectId, ref: 'User', required: true },
          important: { type: Boolean, required: true },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

// Boîte de réception : emails d'un destinataire, du plus récent au plus ancien.
emailSchema.index({ to: 1, sentAt: -1 });
// Page « Importants » : emails importants d'un destinataire, du plus récent au plus ancien.
emailSchema.index({ to: 1, isImportant: 1, sentAt: -1 });

module.exports = mongoose.model('Email', emailSchema);
