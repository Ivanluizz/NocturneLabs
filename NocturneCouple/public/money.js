// Máscara de centavos: nunca usa ponto flutuante para interpretar valores.
const limit = 100000000000n;
export function formatDigits(value) {
  const digits = String(value).replace(/\D/g, '').replace(/^0+(?=\d)/, '').padStart(3, '0');
  const whole = digits.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `R$ ${whole},${digits.slice(-2)}`;
}
export function formatCents(value) {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error('Valor inválido.');
  return formatDigits(String(value));
}
export function parseMoney(value, allowZero = false) {
  const match = String(value).trim().match(/^(?:R\$\s*)?(\d{1,3}(?:\.\d{3})+|\d+),(\d{2})$/);
  if (!match) return NaN;
  const cents = BigInt(match[1].replace(/\./g, '') + match[2]);
  if (cents > limit || (!allowZero && cents === 0n)) return NaN;
  return Number(cents);
}
export function applyMoneyMask(input) {
  input.addEventListener('beforeinput', event => {
    if (!['deleteContentBackward', 'deleteContentForward'].includes(event.inputType) || input.selectionStart !== input.selectionEnd) return;
    const pos = input.selectionStart, backward = event.inputType === 'deleteContentBackward';
    let index = backward ? pos - 1 : pos;
    if (index < 3) return;
    if (/\d/.test(input.value[index] || '')) return;
    while (index >= 3 && index < input.value.length && !/\d/.test(input.value[index])) index += backward ? -1 : 1;
    if (index < 3 || index >= input.value.length) return;
    event.preventDefault();
    input.setRangeText('', index, index + 1, 'start');
    input.dispatchEvent(new Event('input', {bubbles:true}));
  });
  input.addEventListener('input', event => {
    if (event.isComposing) return;
    if (/[^\d\sR$.,]/.test(input.value)) {
      input.setCustomValidity('Use apenas valores positivos em reais.');
      return;
    }
    input.setCustomValidity('');
    const cursor = input.selectionStart ?? input.value.length;
    const digitsAfter = (input.value.slice(cursor).match(/\d/g) || []).length;
    input.value = formatDigits(input.value);
    let at = input.value.length, remaining = digitsAfter;
    while (at > 3 && remaining > 0) { at--; if (/\d/.test(input.value[at])) remaining--; }
    input.setSelectionRange(at, at);
  });
}
