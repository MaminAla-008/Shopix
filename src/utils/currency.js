export const parseAmount = (value) => {
  const normalized = String(value ?? "").replace(/[^\d.-]/g, "");
  const amount = Number(normalized);
  return Number.isFinite(amount) ? amount : 0;
};

export const formatAriary = (value) =>
  `${parseAmount(value).toLocaleString("fr-FR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} Ar`;

export const formatProductPrice = (value) => formatAriary(value);
