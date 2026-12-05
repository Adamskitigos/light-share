const mongoose = require('mongoose');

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
    subject: {
      type: String,
      required: true,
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
  },
  { timestamps: true }
);

// Boîte de réception : emails d'un destinataire, du plus récent au plus ancien.
emailSchema.index({ to: 1, sentAt: -1 });

module.exports = mongoose.model('Email', emailSchema);
