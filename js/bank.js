// The bank: one loan at a time, in three sizes. The next size opens once the one before it is paid back. Every morning the bank takes a part of it, and what the player can't pay is late.
// The windows for it are in main.js (laptop) and phone.js.

/** SIZES: how much the player can borrow. INTEREST: how much more they pay back. DAYS: over how many mornings. OPENS: when the bank takes its part, in minutes of the day. EARLY: how much of the interest still to come is dropped for who pays all at once. SHARE: how much of every sale goes to the bank while something is late. */
export const SIZES = [5000, 10000, 15000], DAYS = 25, OPENS = 480;
const INTEREST = 0.25, EARLY = 0.5, SHARE = 0.5;
/** What is paid back for a loan in total, and every morning. */
export const total = size => size * (1 + INTEREST), rate = size => total(size) / DAYS;

export class Bank {
  /** open: how many sizes the player can choose from. loan: { size, left, late, day }, left: what is still owed, with what is late, day: the last morning that was counted. */
  constructor(saved) { this.reset(saved); }
  reset(saved) { this.open = saved?.open ?? 1; this.loan = saved?.loan ? { ...saved.loan } : null; }
  save() { return this.loan || this.open > 1 ? { open: this.open, ...(this.loan && { loan: { ...this.loan } }) } : undefined; }
  /** Takes a loan. The first part is due the next morning. Gives how much money that is. */
  borrow(size, minutes) { if (this.loan || SIZES.indexOf(size) >= this.open) return 0; this.loan = { size, left: total(size), late: 0, day: Math.floor(minutes / 1440) }; return size; }
  /** Pays some of it. Gives whether that was the last of it. */
  pay(n) {
    const { loan } = this; loan.left -= n; loan.late = Math.max(0, loan.late - n); if (loan.left > 0) return false;
    this.open = Math.max(this.open, Math.min(SIZES.length, SIZES.indexOf(loan.size) + 2)); this.loan = null; return true;
  }
  /** What it costs to pay all of it now. */
  get price() { const { left, late } = this.loan; return left - Math.floor((left - late) * INTEREST / (1 + INTEREST) * EARLY); }
  /** On how many mornings there is still something to pay. */
  get mornings() { const { size, left, late } = this.loan; return Math.ceil((left - late) / rate(size)); }
  /** Counts the mornings that have passed. money: what the player has. Gives null, or { paid, done, late }. */
  step(minutes, money) {
    if (!this.loan) return null; const today = Math.floor(minutes / 1440), now = Math.floor((minutes - OPENS) / 1440); if (this.loan.day > today) this.loan.day = today; if (now <= this.loan.day) return null;
    let paid = 0, done = false;
    while (this.loan && this.loan.day < now) { const { loan } = this; loan.day++; loan.late += Math.min(rate(loan.size), loan.left - loan.late); const n = Math.min(loan.late, money - paid); paid += n; if (n) done = this.pay(n); }
    return { paid, done, late: this.loan?.late ?? 0 };
  }
  /** What the bank keeps of a sale while something is late. */
  share(n) { return this.loan ? Math.min(this.loan.late, Math.ceil(n * SHARE)) : 0; }
}
