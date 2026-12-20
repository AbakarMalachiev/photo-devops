const LEVELS = Object.freeze({
  standard: 24,
  urgent: 2,
  express: 1,
});

function calcReadyHours(urgency) {
  if (!Object.hasOwn(LEVELS, urgency)) {
    throw new Error(`Неизвестный тип срочности: ${urgency}`);
  }
  return LEVELS[urgency];
}

function validate(body) {
  const errors = [];
  if (typeof body.client !== 'string' || body.client.trim().length < 2) {
    errors.push('client: клиент, не меньше 2 символов');
  }
  if (typeof body.item !== 'string' || body.item.trim().length < 2) {
    errors.push('item: формат, не меньше 2 символов');
  }
  if (!Number.isInteger(body.prints) || body.prints <= 0) {
    errors.push('prints: целое число больше 0');
  }
  if (!Object.hasOwn(LEVELS, body.urgency)) {
    errors.push(`urgency: одно из ${Object.keys(LEVELS).join(', ')}`);
  }
  return errors;
}

module.exports = { LEVELS, calcReadyHours, validate };
