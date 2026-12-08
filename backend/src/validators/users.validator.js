const r = require('../utils/rules');
const { USER_STATUS } = require('../utils/constants');

module.exports = {
  userStatusSchema: r.schema({ status: r.oneOf('Status', [USER_STATUS.ACTIVE, USER_STATUS.BLOCKED]) }), // 'deleted' is set only by the customer
};
