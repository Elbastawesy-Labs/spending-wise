// Locale is set once by the i18n provider; format helpers read it so call
// sites don't need to thread the locale through every call.
let currentLocale: "en" | "ar" = "en";

export const setFormatLocale = (l: "en" | "ar") => {
  currentLocale = l;
};

const tag = () => (currentLocale === "ar" ? "ar-EG" : "en-US");

const number2 = (value: number | string) =>
  new Intl.NumberFormat(tag(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
    Number(value)
  );

// Money with an explicit currency symbol (works for any custom currency).
export const money = (value: number | string, symbol = "") =>
  symbol ? `${symbol} ${number2(value)}` : number2(value);

// Gold weight in grams.
export const grams = (value: number | string) =>
  `${new Intl.NumberFormat(tag(), { maximumFractionDigits: 3 }).format(Number(value))} g`;

export const formatDate = (value: string) =>
  new Date(value).toLocaleDateString(tag(), {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

export const todayISO = () => new Date().toISOString().slice(0, 10);
