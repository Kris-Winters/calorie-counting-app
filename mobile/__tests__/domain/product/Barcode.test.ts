import { Barcode } from '@/domain/product/Barcode';

describe('Barcode', () => {
  it('takes 8 digits', () => {
    const barcode = new Barcode('96385074');

    expect(barcode.value).toBe('96385074');
  });

  it('takes 14 digits', () => {
    const barcode = new Barcode('12345678901231');

    expect(barcode.value).toBe('12345678901231');
  });

  it('keeps a leading 0', () => {
    const barcode = new Barcode('0012345678905');

    expect(barcode.value).toBe('0012345678905');
  });

  it('does not take 7 digits', () => {
    expect(() => new Barcode('9638507')).toThrow('A barcode is 8 to 14 digits.');
  });

  it('does not take 15 digits', () => {
    expect(() => new Barcode('123456789012345')).toThrow('A barcode is 8 to 14 digits.');
  });

  it('does not take letters', () => {
    expect(() => new Barcode('54490000A0996')).toThrow('A barcode is 8 to 14 digits.');
  });
});
