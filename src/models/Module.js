const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

const moduleSchema = new mongoose.Schema(
  {
    // Code du module, stocké en majuscules (ex. INF201).
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    // Intitulé du module (ex. Programmation web).
    name: {
      type: String,
      required: true,
      trim: true,
    },
    // Enseignants du module : comptes User (rôle enseignant).
    teachers: {
      type: [{ type: ObjectId, ref: 'User' }],
      default: [],
    },
  },
  { timestamps: true }
);

// « Quels modules enseigne cet utilisateur ? » (Sprint 4).
moduleSchema.index({ teachers: 1 });

module.exports = mongoose.model('Module', moduleSchema);
