const ROLES = Object.freeze({
  CUSTOMER: 'customer',
  BROKER: 'broker',
  ADMIN: 'admin',
  SUPER_ADMIN: 'super_admin',
});

const STAFF_ROLES = Object.freeze([ROLES.BROKER, ROLES.ADMIN, ROLES.SUPER_ADMIN]);
const ADMIN_ROLES = Object.freeze([ROLES.ADMIN, ROLES.SUPER_ADMIN]);

module.exports = {
  ROLES,
  STAFF_ROLES,
  ADMIN_ROLES,
  ALL_ROLES: Object.values(ROLES),
};
