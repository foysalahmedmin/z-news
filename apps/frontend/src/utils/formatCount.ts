const formatter = new Intl.NumberFormat("bn-BD", {
  notation: "compact",
  compactDisplay: "long",
  maximumFractionDigits: 1,
});

/** "৯৫০", "২.৯ হাজার", "১.৩ লাখ" */
export const formatCount = (count: number) => formatter.format(count);
