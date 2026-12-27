/** Comprueba dígito de control EAN-13/GTIN-13 (ponderación 1 y 3 desde la derecha). */
export function isValidEan13CheckDigit(digits13: string): boolean {
  if (!/^\d{13}$/.test(digits13)) {
    return false;
  }
  let sum = 0;
  for (let index = 0; index < 12; index += 1) {
    const digit = Number(digits13[index]);
    sum += index % 2 === 0 ? digit : digit * 3;
  }
  const check = (10 - (sum % 10)) % 10;
  return check === Number(digits13[12]);
}