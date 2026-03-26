import { CreditEntry } from "@app/types";
type ExpiringCredits = {
  amount: number;
  day: number;
};

enum planCredit {
  STARTER = 100,
  GROWTH = 300,
  PROFESSIONAL = 1500,
  ENTERPRISE = 3000,
  PILOT = 100,
}

export const getPlanExhausted = (remainingCredits: number, plan: string): boolean => {
  const planName = plan?.toUpperCase();
  const planCreditLimit = planCredit[planName as keyof typeof planCredit];
  if (!planCreditLimit) {
    return false;
  }

  return remainingCredits < planCreditLimit * 0.2;
};

export const getLatestExpiringCredits = (creditEntries?: CreditEntry[]): ExpiringCredits => {
  if (!creditEntries || creditEntries.length === 0) {
    return { amount: 0, day: 0 };
  }

  const latestExpiringDate = new Date(creditEntries[0].expires_at);
  const today = new Date();
  const timeDiff = latestExpiringDate.getTime() - today.getTime();
  const daysLeft = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));

  let amount = 0;
  for (const entry of creditEntries) {
    const entryExpiryDate = new Date(entry.expires_at);
    const expiryDiff = entryExpiryDate.getTime() - today.getTime();
    const entryDaysLeft = Math.ceil(expiryDiff / (1000 * 60 * 60 * 24));
    if (entryDaysLeft === daysLeft) {
      amount += entry.amount;
    }
  }

  return { amount: amount, day: daysLeft };
};
