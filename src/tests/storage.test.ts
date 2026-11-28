import { describe, expect, it } from 'vitest';
import { newManualSlotId } from '../storage/db';

describe('Slot penyimpanan manual', () => {
  it('setiap slot manual mendapat ID unik sehingga tidak saling menimpa', () => {
    const ids = Array.from({ length: 25 }, () => newManualSlotId());
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id) => id.startsWith('slot_'))).toBe(true);
  });
});
