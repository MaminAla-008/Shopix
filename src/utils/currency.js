export const parseAmount = (value) => {
  const normalized = String(value ?? "").replace(/[^\d.-]/g, "");
  const amount = Number(normalized);
  return Number.isFinite(amount) ? amount : 0;
};

export const USD_TO_MGA_RATE = 4611.23; // USD/MGA rate on 2026-12-04.

export const convertUsdToAriary = (value) =>
  Math.round((parseAmount(value) * USD_TO_MGA_RATE) / 1000) * 1000;

export const formatAriary = (value) =>
  `${parseAmount(value).toLocaleString("fr-FR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} Ar`;

export const formatProductPrice = (value) => formatAriary(value);
