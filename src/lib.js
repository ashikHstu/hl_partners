export const CURRENCIES = { USD: "$", BDT: "৳", EUR: "€", GBP: "£", INR: "₹" };

export const money = (n, cur = "USD") =>
  `${n < 0 ? "−" : ""}${CURRENCIES[cur] || ""}${Math.abs(n).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I
export const genCode = () =>
  Array.from({ length: 6 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join("");

const sum = (list) => list.reduce((s, x) => s + Number(x.amount || 0), 0);

/**
 * Core business maths.
 *  budget          = total contributed − total cost
 *  share           = total cost ÷ number of partners (costs are split equally)
 *  partner.remaining = what the partner contributed − their share of cost
 *  (the partners' remaining amounts always add up to the current budget)
 */
export function calc(partners, contributions, expenses) {
  const totalIn = sum(contributions);
  const totalCost = sum(expenses);
  const share = totalCost / partners.length;
  const rows = partners.map((p) => {
    const contributed = sum(contributions.filter((c) => c.partnerId === p.id));
    return { ...p, contributed, share, remaining: contributed - share, pct: totalIn ? (contributed / totalIn) * 100 : 0 };
  });
  return { totalIn, totalCost, budget: totalIn - totalCost, share, rows };
}
