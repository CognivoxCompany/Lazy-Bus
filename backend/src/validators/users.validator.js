const r = require('../utils/rules');
const { USER_STATUS } = require('../utils/constants');

module.exports = {
  userStatusSchema: r.schema({ status: r.oneOf('Status', Object.values(USER_STATUS)) }),
};
