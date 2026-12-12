export function cpfDigits(value: string): string {
  return value.replace(/\D+/g, "").slice(0, 11);
}

/** "52998224725" -> "529.982.247-25", formatting as the user types. */
export function maskCpf(value: string): string {
  const digits = cpfDigits(value);
  return digits
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2");
}

/** Same check-digit rule the API applies (`_is_valid_cpf`). */
export function isValidCpf(value: string): boolean {
  const cpf = cpfDigits(value);
  if (!/^\d{11}$/.test(cpf) || new Set(cpf).size === 1) return false;

  for (const position of [9, 10]) {
    let total = 0;
    for (let digit = 0; digit < position; digit += 1) {
      total += Number(cpf[digit]) * (position + 1 - digit);
    }
    const expected = ((total * 10) % 11) % 10;
    if (Number(cpf[position]) !== expected) return false;
  }
  return true;
}
