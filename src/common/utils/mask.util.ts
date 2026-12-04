/**
 * `13800000001` → `138****0001`
 * */
export function maskPhone(phone: string | null | undefined): string {
  if (!phone) return '';
  return phone.length === 11
    ? `${phone.slice(0, 3)}****${phone.slice(-4)}`
    : phone;
}
