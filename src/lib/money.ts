// Helpers de conversion argent. Pur, déterministe.
// Interne = CENTIMES (entiers). Affichage = euros.

/**
 * Formate des centimes en chaîne euros "12,34 €" (format FR).
 * Ex: 1234 -> "12,34 €", 0 -> "0,00 €", -500 -> "-5,00 €".
 */
export function formatCents(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  const euros = Math.floor(abs / 100);
  const rem = abs % 100;
  return `${sign}${euros},${rem.toString().padStart(2, '0')} €`;
}

/**
 * Parse une saisie utilisateur ("12,34", "12.34", "12") en centimes entiers.
 * Renvoie null si la saisie est invalide (vide, non numérique, trop de décimales).
 * Ne fait PAS la validation métier "> 0" (c'est le rôle de l'appelant).
 */
export function parseAmountToCents(input: string): number | null {
  const trimmed = input.trim().replace(',', '.');
  if (trimmed === '') return null;

  // Autorise: entier, ou décimal avec 1 ou 2 chiffres après le point.
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;

  const [intPart, decPart = ''] = trimmed.split('.');
  const cents = Number(intPart) * 100 + Number(decPart.padEnd(2, '0'));
  return cents;
}
