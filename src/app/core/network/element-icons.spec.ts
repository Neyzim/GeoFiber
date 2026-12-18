import { ELEMENT_ICONS } from './element-icons';
import { ELEMENT_GROUPS } from './network-catalog';

describe('element-icons', () => {
  it('cada tipo tem a sua silhueta, diferente das outras', () => {
    const paths = ELEMENT_GROUPS.map((group) => ELEMENT_ICONS[group.group]);
    expect(paths.every((path) => /^M[\d\sA-Za-z.,-]+$/.test(path))).toBe(true);
    expect(new Set(paths).size).toBe(ELEMENT_GROUPS.length);
  });
});
