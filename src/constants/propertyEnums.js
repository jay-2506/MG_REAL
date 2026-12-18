const PROPERTY_SEGMENTS = Object.freeze(['residential', 'commercial']);

const PROPERTY_TYPES = Object.freeze([
  'apartment',
  'villa',
  'independent_house',
  'residential_plot',
  'office',
  'shop',
  'showroom',
  'commercial_plot',
  'new_project',
]);

const TRANSACTION_TYPES = Object.freeze(['buy', 'rent', 'lease']);

const AREA_UNITS = Object.freeze(['sqft', 'sqyd']);

const FURNISHING_STATUSES = Object.freeze(['unfurnished', 'semi_furnished', 'fully_furnished']);

const POSSESSION_STATUSES = Object.freeze(['ready_to_move', 'under_construction', 'resale']);

const VERIFICATION_STATUSES = Object.freeze(['unverified', 'pending', 'verified']);

const AVAILABILITY_STATUSES = Object.freeze(['available', 'under_offer', 'sold', 'rented']);

const LISTING_STATUSES = Object.freeze(['draft', 'published', 'archived']);

module.exports = {
  PROPERTY_SEGMENTS,
  PROPERTY_TYPES,
  TRANSACTION_TYPES,
  AREA_UNITS,
  FURNISHING_STATUSES,
  POSSESSION_STATUSES,
  VERIFICATION_STATUSES,
  AVAILABILITY_STATUSES,
  LISTING_STATUSES,
};
