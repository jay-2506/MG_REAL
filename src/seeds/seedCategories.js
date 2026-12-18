const { connectDB, disconnectDB } = require('../config/db');
const { PropertyCategory } = require('../models');

const INITIAL_CATEGORIES = [
  {
    name: 'Apartments & Flats',
    slug: 'apartments-and-flats',
    segment: 'residential',
    description: 'Corner residences, penthouses, and gated apartments across Ahmedabad.',
    displayOrder: 1,
  },
  {
    name: 'Villas & Independent Houses',
    slug: 'villas-and-independent-houses',
    segment: 'residential',
    description: 'Low-density courtyard villas and private residential bungalows.',
    displayOrder: 2,
  },
  {
    name: 'Residential Plots',
    slug: 'residential-plots',
    segment: 'residential',
    description: 'Gated NA/NOC residential plots measured in sq. yd. and sq. ft.',
    displayOrder: 3,
  },
  {
    name: 'New Development Projects',
    slug: 'new-development-projects',
    segment: 'residential',
    description: 'Select newly launched residential developments in Ahmedabad.',
    displayOrder: 4,
  },
  {
    name: 'Commercial Offices',
    slug: 'commercial-offices',
    segment: 'commercial',
    description: 'Corporate floorplates and executive suites along SG Highway & GIFT City.',
    displayOrder: 5,
  },
  {
    name: 'Shops & Showrooms',
    slug: 'shops-and-showrooms',
    segment: 'commercial',
    description: 'High-visibility ground-floor retail bays and flagship showrooms.',
    displayOrder: 6,
  },
  {
    name: 'Commercial Plots',
    slug: 'commercial-plots',
    segment: 'commercial',
    description: 'Commercial land parcels suited for institutional or retail development.',
    displayOrder: 7,
  },
];

async function seedCategories() {
  await connectDB();
  for (const cat of INITIAL_CATEGORIES) {
    await PropertyCategory.findOneAndUpdate(
      { slug: cat.slug },
      { $set: cat },
      { upsert: true, new: true }
    );
  }
  console.log(`Seeded ${INITIAL_CATEGORIES.length} property categories.`);
  await disconnectDB();
}

if (require.main === module) {
  seedCategories().catch((err) => {
    console.error('Category seed failed:', err.message);
    process.exit(1);
  });
}

module.exports = { INITIAL_CATEGORIES, seedCategories };
