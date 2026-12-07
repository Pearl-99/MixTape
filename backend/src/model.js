import mongoose from 'mongoose'
import {
  designs,
  themes,
  decorations,
  idPattern,
  uniqueOriginals,
} from './validation.js'
const requiredText = (maxlength) => ({
  type: String,
  required: true,
  trim: true,
  maxlength,
})
const song = new mongoose.Schema(
  {
    spotifyTrackId: { ...requiredText(22), match: idPattern },
    spotifyUrl: requiredText(512),
    title: { type: String, trim: true, maxlength: 160, default: '' },
    artist: { type: String, trim: true, maxlength: 160, default: '' },
    repeat: Boolean,
    albumArt: { type: String, maxlength: 512 },
    personalNote: { type: String, maxlength: 600 },
    position: { type: Number, min: 0, max: 14, required: true },
  },
  { _id: false },
)
const schema = new mongoose.Schema(
  {
    title: requiredText(100),
    recipientName: requiredText(64),
    senderName: requiredText(64),
    introMessage: { type: String, maxlength: 1600 },
    designType: { type: String, enum: designs, required: true },
    theme: { type: String, enum: themes, required: true },
    decoration: { type: String, enum: decorations },
    coverImage: { type: String, default: '' },
    coverAssetId: { type: String, select: false },
    songs: {
      type: [song],
      validate: (v) => v.length > 0 && v.length <= 15 && uniqueOriginals(v),
    },
    shareSlug: { type: String, unique: true, required: true },
    editTokenHash: {
      type: String,
      select: false,
      unique: true,
      required: true,
    },
    passwordHash: { type: String, select: false },
    isPasswordProtected: { type: Boolean, default: false },
  },
  { timestamps: true, optimisticConcurrency: true },
)
export const Mixtape = mongoose.model('Mixtape', schema)
