const ENQUIRY_TYPES = Object.freeze([
  'contact_advisor',
  'callback',
  'general',
  'sell_property',
]);

const LEAD_STATUSES = Object.freeze([
  'new',
  'contacted',
  'site_visit',
  'negotiation',
  'closed',
  'lost',
]);

const VISIT_SLOTS = Object.freeze(['morning', 'afternoon', 'evening']);

const VISIT_STATUSES = Object.freeze([
  'requested',
  'confirmed',
  'rescheduled',
  'completed',
  'cancelled',
]);

const LEAD_ACTION_TYPES = Object.freeze([
  'status_change',
  'assignment',
  'note_added',
  'follow_up_scheduled',
  'visit_linked',
]);

module.exports = {
  ENQUIRY_TYPES,
  LEAD_STATUSES,
  VISIT_SLOTS,
  VISIT_STATUSES,
  LEAD_ACTION_TYPES,
};
