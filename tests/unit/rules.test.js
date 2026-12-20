const { calcReadyHours, validate } = require('../../src/rules');

describe('calcReadyHours — срок готовности, ч', () => {
  test('обычный заказ готов за 24 часа', () => {
    expect(calcReadyHours('standard')).toBe(24);
  });

  test('срочный заказ готов за 2 часа', () => {
    expect(calcReadyHours('urgent')).toBe(2);
  });

  test('экспресс-заказ готов за 1 час', () => {
    expect(calcReadyHours('express')).toBe(1);
  });

  test('неизвестное значение вызывает ошибку', () => {
    expect(() => calcReadyHours('unknown')).toThrow();
  });
});

describe('validate — проверка входных данных', () => {
  test('корректный фотозаказ проходит валидацию', () => {
    const body = { client: 'Анна', item: 'Фото 10x15', prints: 4, urgency: 'standard' };
    expect(validate(body)).toEqual([]);
  });

  test('пустая запись содержит четыре ошибки', () => {
    expect(validate({})).toHaveLength(4);
  });
});
