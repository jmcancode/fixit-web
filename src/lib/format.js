// $75 for whole dollars, $899.50 when there are cents.
export const formatPrice = (amount, currency = "usd") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    ...(Number.isInteger(amount) ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  }).format(amount);

export const telHref = (phone) => `tel:${phone.replace(/\D/g, "")}`;

export const YEAR = new Date().getFullYear();
