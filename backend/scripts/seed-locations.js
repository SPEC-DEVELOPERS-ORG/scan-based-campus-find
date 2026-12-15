// seed-locations.js - adds 10 sample campus locations. Safe to run again (no duplicates).
// Run:  npm run seed:locations   (edit the list below to match your real campus)
import { connectDb, disconnectDb } from '../src/config/db.js';
import CampusLocation from '../src/models/CampusLocation.js';

const LOCATIONS = [
  'Main Gate',
  'Library',
  'Cafeteria',
  'Student Center',
  'Dormitory A',
  'Lecture Hall 1',
  'Sports Field',
  'Registrar Office',
  'Security Office',
  'Computer Lab',
];

async function main() {
  await connectDb();
  try {
    let added = 0;
    for (const name of LOCATIONS) {
      const exists = await CampusLocation.findOne({ name }).collation({ locale: 'en', strength: 2 });
      if (!exists) {
        await CampusLocation.create({ name });
        added += 1;
      }
    }
    console.log(`Done. ${added} location(s) added, ${LOCATIONS.length - added} already existed.`);
  } finally {
    await disconnectDb();
  }
}

main().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
