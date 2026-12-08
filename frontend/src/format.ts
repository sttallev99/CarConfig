const euro = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

export const formatPrice = (value: number) => euro.format(value);
export const formatExtra = (value: number) => (value === 0 ? "Included" : `+${euro.format(value)}`);
