// CampusLocation.js - a named place on campus (Library, Cafeteria, ...) used in reports and search filters.
import mongoose from 'mongoose';

const locationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    buildingCode: { type: String, trim: true, maxlength: 20 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Names are unique, ignoring upper/lower case ("library" = "Library").
locationSchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

export function toLocationResponse(location) {
  return {
    id: String(location._id),
    name: location.name,
    buildingCode: location.buildingCode ?? null,
    isActive: location.isActive,
  };
}

export default mongoose.model('CampusLocation', locationSchema);
