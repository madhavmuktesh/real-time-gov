const bcrypt = require('bcrypt');

const COST = 12;

// Compared against when an account does not exist, so a failed login takes the
// same time either way and cannot be used to discover registered emails/IDs.
const DUMMY_HASH = bcrypt.hashSync('timing-attack-padding', COST);

exports.hashPassword = (plain) => bcrypt.hash(plain, COST);

exports.verifyPassword = async (plain, hash) => {
  if (typeof plain !== 'string' || !plain) return false;
  const ok = await bcrypt.compare(plain, hash || DUMMY_HASH);
  return Boolean(hash) && ok;
};
