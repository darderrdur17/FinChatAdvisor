/**
 * Deterministic, context-aware response engine used when the AI provider is
 * unavailable or out of credits. Rather than selecting a static template by
 * keyword, it extracts amounts, percentages, timeframes, user profile fields
 * and earlier turns from the conversation, then computes a question-specific
 * reply. Every branch is unit-testable and has no network dependency.
 */

const MONEY_CUES =
  /\$|dollar|earn|income|salary|take[- ]home|paycheck|spend|expens|cost|rent|mortgage|budget|save|saving|debt|owe|loan|credit card|limit|balance|goal|target|price|payment|per month|a month|monthly|weekly|annual|worth|latte|coffee|grocery|bill/i;

const ROLE_CUES = [
  {
    key: 'income',
    pattern: /earn|income|salary|take[- ]home|paycheck|make \$|budget\b/gi,
  },
  { key: 'rent', pattern: /rent|mortgage|housing/gi },
  { key: 'debt', pattern: /owe|debt|loan|credit card|borrow|balance of/gi },
  {
    key: 'savings',
    pattern: /have saved|already saved|currently saved|savings of|emergency fund of/gi,
  },
  { key: 'limit', pattern: /limit/gi },
  { key: 'expenses', pattern: /spend|expens|spending|bills|costs|outgoings/gi },
  {
    key: 'goal',
    pattern: /save[^.?!]{0,40}\bfor\b|want to save|save up for|to save|goal|target/gi,
  },
];

/** Pick the role whose cue sits closest before a money mention. */
function closestRole(before) {
  let best = null;
  for (const { key, pattern } of ROLE_CUES) {
    pattern.lastIndex = 0;
    let match;
    while ((match = pattern.exec(before)) !== null) {
      const distance = before.length - (match.index + match[0].length);
      if (distance <= 35 && (!best || distance < best.distance)) best = { key, distance };
    }
  }
  return best ? best.key : null;
}

const CONCEPTS = [
  {
    test: /\bapr\b.*\bapy\b|\bapy\b.*\bapr\b|\bannual percentage yield\b/i,
    title: 'APR vs APY',
    body: '**APR** is the stated yearly rate without compounding. **APY** includes compounding, so a 5% APR compounded monthly works out to about **5.12% APY**. On debt, compare APRs; on savings, compare APYs.',
    action: 'Check how often interest compounds before comparing two offers.',
  },
  {
    test: /compound interest|compounding/i,
    title: 'Compound interest',
    body: '**Compound interest** means you earn interest on your previous interest. At 7% a year, $1,000 becomes about **$1,967 in 10 years** and **$3,870 in 20 years** with no extra deposits.',
    action: 'Time is the biggest lever: starting earlier usually beats contributing more later.',
  },
  {
    test: /\bindex funds?\b|\betfs?\b|\bmutual funds?\b/i,
    title: 'Index funds and ETFs',
    body: 'An **index fund** tracks a basket such as the S&P 500 instead of picking individual companies. An **ETF** is the same idea traded on an exchange like a stock. Both spread risk across many holdings, usually with low fees.',
    action:
      'Compare expense ratios, not just past returns; 0.10% vs 0.75% compounds into a large gap over decades.',
  },
  {
    test: /inflation|purchasing power/i,
    title: 'Inflation',
    body: '**Inflation** is the rate prices rise over time. At 3% a year, something costing $100 today costs about **$134 in 10 years**, so cash sitting idle loses buying power.',
    action:
      'Keep short-term money in high-yield savings and invest long-term money with growth potential.',
  },
  {
    test: /net worth/i,
    title: 'Net worth',
    body: '**Net worth = assets - liabilities**. Assets include cash, investments and property you own; liabilities include loans, credit cards and mortgages.',
    action:
      'List both columns once a quarter; watching the trend matters more than any single month.',
  },
  {
    test: /credit utilization|utilization ratio/i,
    title: 'Credit utilization',
    body: '**Credit utilization** is your card balance divided by your credit limit. A $600 balance on a $3,000 limit is **20%**. Keeping it under **30%** (and ideally under 10%) helps protect your score.',
    action:
      'Paying before the statement closes lowers the reported balance even if you pay in full later.',
  },
  {
    test: /debt[- ]to[- ]income|\bdti\b/i,
    title: 'Debt-to-income ratio',
    body: '**DTI** is total monthly debt payments divided by gross monthly income. Lenders often prefer **under 36%**, with housing under 28%.',
    action:
      'Add up rent, loan and card minimums, then divide by monthly income to get your number.',
  },
  {
    test: /401\(k\)|roth ira|\bira\b|retirement account|pension/i,
    title: 'Retirement accounts',
    body: 'A **401(k)** is offered through an employer, often with a matching contribution worth capturing first. An **IRA** is opened yourself; a **Roth** uses after-tax dollars for tax-free withdrawals later, while traditional uses pre-tax dollars.',
    action:
      'At minimum, contribute enough to get the full employer match before prioritising other accounts.',
  },
  {
    test: /rule of 72/i,
    title: 'Rule of 72',
    body: 'Divide **72 by the annual return** to estimate how many years it takes money to double. At 6%, that is about **12 years**; at 8%, about **9 years**.',
    action: 'Use it for a quick sanity check on growth projections, not as an exact forecast.',
  },
  {
    test: /sinking fund/i,
    title: 'Sinking fund',
    body: 'A **sinking fund** is a small monthly set-aside for a predictable expense such as car repairs or annual insurance. Saving $50 a month builds $600 in a year.',
    action:
      'Give each irregular bill its own labelled bucket so it never derails your monthly budget.',
  },
  {
    test: /amorti[sz]ation|\bprincipal\b|refinanc/i,
    title: 'Amortization, principal and refinancing',
    body: '**Principal** is the amount you borrowed. **Amortization** is how each payment splits between interest and principal; early payments are mostly interest. **Refinancing** replaces a loan with a new one, usually to lower the rate or change the term.',
    action:
      'Compare the new total interest and any closing costs, not just the new monthly payment.',
  },
  {
    test: /\bhsa\b|health savings account/i,
    title: 'Health savings account',
    body: 'An **HSA** pairs with a high-deductible health plan. Contributions are tax-deductible, growth is tax-free, and withdrawals for qualified medical costs are tax-free.',
    action: 'If eligible, it is one of the most tax-efficient accounts available.',
  },
  {
    test: /expense ratio|dividend|\byield\b|liquidity|brokerage|capital gain/i,
    title: 'Investing terms',
    body: '**Expense ratio** is the annual fund fee. **Dividend** is a share of company profits paid to holders; **yield** is that payout as a percentage of price. **Liquidity** is how quickly an asset turns into cash without a big price discount.',
    action: 'Fees and liquidity are the two details easiest to overlook before buying.',
  },
  {
    test: /emergency fund/i,
    title: 'Emergency fund',
    body: 'An **emergency fund** covers unexpected essentials (job loss, repairs, medical bills) in cash you can reach the same day. The usual target is **3 to 6 months of essential expenses**.',
    action:
      'Keep it separate from investments so a market drop never forces you to sell at a loss.',
  },
];

function detectCurrency(text) {
  if (/\bSGD\b|S\$/i.test(text)) return 'S$';
  if (/US\$|\bUSD\b/i.test(text)) return '$';
  if (text.includes('€')) return '€';
  if (text.includes('£')) return '£';
  return '$';
}

function formatMoney(value, currency = '$') {
  if (!Number.isFinite(Number(value))) return `${currency}0`;
  const rounded = Math.round(Number(value) * 100) / 100;
  return `${currency}${rounded.toLocaleString('en-US', {
    minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatMonths(months) {
  const rounded = Math.max(0, Math.ceil(months));
  if (rounded < 12) return `${rounded} month${rounded === 1 ? '' : 's'}`;
  const years = Math.floor(rounded / 12);
  const rest = rounded % 12;
  return rest
    ? `${years} year${years === 1 ? '' : 's'} and ${rest} month${rest === 1 ? '' : 's'}`
    : `${years} year${years === 1 ? '' : 's'}`;
}

/** Extract numeric facts from one utterance. */
function parseFacts(rawText, currencyHint = '$') {
  const text = String(rawText || '');
  const lower = text.toLowerCase();
  const currency = detectCurrency(text) === '$' ? currencyHint : detectCurrency(text);
  const facts = {
    currency,
    amounts: [],
    income: null,
    expenses: null,
    rent: null,
    debt: null,
    savings: null,
    goal: null,
    contribution: null,
    limit: null,
    percents: [],
    ratePercent: null,
    durationMonths: null,
    frequency: null,
    age: null,
  };

  const moneyPattern =
    /(?:(S\$|US\$|USD|SGD|€|£|\$)\s*)?(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)([kKmM])?(?![\w])/gi;
  let match;
  while ((match = moneyPattern.exec(text)) !== null) {
    const [full, symbol, digits, suffix] = match;
    const after = lower.slice(match.index + full.length, match.index + full.length + 14);
    if (/^\s*(%|percent\b)/.test(after)) continue;
    if (
      !symbol &&
      !suffix &&
      /^\s*(weeks?|wks?|months?|mos?|years?|yrs?|days?|hours?)\b/.test(after)
    ) {
      continue;
    }
    const numeric =
      Number(digits.replace(/,/g, '')) * (suffix ? (suffix.toLowerCase() === 'k' ? 1000 : 1e6) : 1);
    if (!Number.isFinite(numeric) || numeric <= 0) continue;
    const before = lower.slice(Math.max(0, match.index - 40), match.index);
    const window = `${before} ${after}`;
    const explicitMoney = Boolean(symbol) || Boolean(suffix);
    if (!explicitMoney && !MONEY_CUES.test(window)) continue;
    if (
      !explicitMoney &&
      numeric >= 1900 &&
      numeric <= 2100 &&
      !/\$|dollar|income|budget|save|cost/i.test(window)
    ) {
      continue;
    }
    if (/\b\d+\s*(years? old|year-old|yo)\b/.test(window) && !explicitMoney) continue;

    facts.amounts.push({ value: numeric, raw: full.trim(), index: match.index });
    const role = closestRole(before);
    if (role && facts[role] === null) facts[role] = numeric;
  }

  if (
    facts.goal === null &&
    facts.income === null &&
    facts.expenses === null &&
    facts.debt === null &&
    facts.amounts.length &&
    /save[^.?!]{0,40}\bfor\b|goal of|target of|want to save|save up for/.test(lower)
  ) {
    facts.goal = facts.amounts[0].value;
  }

  const percentPattern = /(\d+(?:\.\d+)?)\s*(?:%|percent\b)/gi;
  while ((match = percentPattern.exec(text)) !== null) {
    const value = Number(match[1]);
    if (!Number.isFinite(value) || value > 1000) continue;
    facts.percents.push(value);
    const before = lower.slice(Math.max(0, match.index - 35), match.index);
    const after = lower.slice(match.index + match[0].length, match.index + match[0].length + 18);
    if (
      facts.ratePercent === null &&
      /interest|apr|apy|rate|return|yield/.test(`${before} ${after}`)
    ) {
      facts.ratePercent = value;
    }
  }

  const durationPattern = /(\d+(?:\.\d+)?)\s*(weeks?|wks?|months?|mos?|years?|yrs?)\b/gi;
  while ((match = durationPattern.exec(text)) !== null) {
    const value = Number(match[1]);
    const unit = match[2].toLowerCase();
    const months = unit.startsWith('w') ? value * 0.25 : unit.startsWith('y') ? value * 12 : value;
    if (facts.durationMonths === null || months > facts.durationMonths)
      facts.durationMonths = months;
  }
  if (/\b(per week|a week|each week|every week|weekly)\b/.test(lower)) facts.frequency = 'weekly';
  else if (/\b(per month|a month|each month|every month|monthly|\/mo)\b/.test(lower))
    facts.frequency = 'monthly';
  else if (/\b(per year|a year|annually|each year|every year)\b/.test(lower))
    facts.frequency = 'yearly';

  if (facts.frequency === 'monthly' && facts.amounts.length && facts.contribution === null) {
    const nonRole = facts.amounts.find((amount) => {
      if (
        [facts.income, facts.expenses, facts.rent, facts.debt, facts.goal, facts.limit].includes(
          amount.value,
        )
      ) {
        return false;
      }
      const nearby = lower.slice(Math.max(0, amount.index - 30), amount.index);
      return /contribut|set aside|put aside|save|goal|monthly payment|pay/.test(nearby);
    });
    if (nonRole) facts.contribution = nonRole.value;
  }

  const ageMatch = text.match(
    /\b(?:i am|i'm|age)\s*(\d{1,2})\b|\b(\d{1,2})\s*(?:years old|year-old|yo)\b/i,
  );
  if (ageMatch) facts.age = Number(ageMatch[1] || ageMatch[2]);

  return facts;
}

/** Merge profile fields and prior turns (current utterance always wins). */
function collectFacts(message, context = {}) {
  const currency = detectCurrency(message);
  const current = parseFacts(message, currency);
  const history = Array.isArray(context?.previousMessages)
    ? context.previousMessages.slice(-6)
    : [];

  for (const turn of history) {
    if (!turn || typeof turn.content !== 'string') continue;
    const prior = parseFacts(turn.content, currency);
    const keys = [
      'income',
      'expenses',
      'rent',
      'debt',
      'savings',
      'goal',
      'limit',
      'durationMonths',
      'ratePercent',
      'age',
    ];
    for (const key of keys) {
      if (current[key] === null && prior[key] !== null) current[key] = prior[key];
    }
    if (current.amounts.length === 0) current.amounts.push(...prior.amounts.slice(0, 2));
    if (current.percents.length === 0) current.percents.push(...prior.percents.slice(0, 2));
  }

  const profile = context?.userProfile || {};
  if (current.income === null && Number.isFinite(Number(profile.income)))
    current.income = Number(profile.income);
  if (current.expenses === null && Number.isFinite(Number(profile.expenses)))
    current.expenses = Number(profile.expenses);
  if (current.age === null && Number.isFinite(Number(profile.age)))
    current.age = Number(profile.age);
  return current;
}

function findConcept(text) {
  return CONCEPTS.find((concept) => concept.test.test(text)) || null;
}

function isFollowUp(text) {
  return /^\s*(and|what about|how about|what if|how long|how much|then|so|that|it|those|same)\b/i.test(
    text,
  );
}

function buildBudgetReply(facts, text) {
  const cur = facts.currency;
  const income = facts.income;
  const rent = facts.rent;
  const expenses = facts.expenses;
  const custom = facts.percents.filter((p) => p > 0 && p <= 100);
  const lines = [];

  if (income) {
    const splits = custom.length >= 3 ? custom : [50, 30, 20];
    const [needsPct, wantsPct, savingsPct] = splits;
    const sum = needsPct + wantsPct + savingsPct;
    lines.push(
      `**Your ${formatMoney(income, cur)} monthly plan** (${needsPct}/${wantsPct}/${savingsPct} split${
        sum === 100 ? '' : `, note these add to ${sum}%`
      }):`,
    );
    lines.push(`- **Needs (${needsPct}%)**: ${formatMoney((income * needsPct) / 100, cur)}`);
    lines.push(`- **Wants (${wantsPct}%)**: ${formatMoney((income * wantsPct) / 100, cur)}`);
    lines.push(
      `- **Savings or debt payoff (${savingsPct}%)**: ${formatMoney((income * savingsPct) / 100, cur)}`,
    );

    if (rent) {
      const rentPct = (rent / income) * 100;
      const needsBudget = (income * needsPct) / 100;
      lines.push(
        `Your ${formatMoney(rent, cur)} rent is **${rentPct.toFixed(1)}%** of income${
          rent > needsBudget
            ? `, which is ${formatMoney(rent - needsBudget, cur)} above your needs allocation. Consider a roommate, refinancing, or a higher income target.`
            : `, leaving ${formatMoney(needsBudget - rent, cur)} in needs for groceries, utilities and transport.`
        }`,
      );
    }
    if (expenses) {
      const leftover = income - expenses;
      lines.push(
        leftover >= 0
          ? `With ${formatMoney(expenses, cur)} in current spending, you have **${formatMoney(leftover, cur)}** unallocated (${((leftover / income) * 100).toFixed(1)}% of income).`
          : `Your ${formatMoney(expenses, cur)} spending exceeds income by **${formatMoney(-leftover, cur)}** a month, so the first job is closing that gap.`,
      );
    }
    lines.push(
      'What fixed bills do you have each month? I can fit them into those buckets precisely.',
    );
  } else if (rent || expenses) {
    const base = rent || expenses;
    lines.push(
      `With ${formatMoney(base, cur)} in ${rent ? 'housing' : 'monthly expenses'}, a 50/30/20 split implies a take-home income of about **${formatMoney(base / 0.5, cur)}** if needs stay at 50%.`,
    );
    lines.push(
      'Tell me your monthly take-home pay and I will calculate exact dollar amounts for each bucket.',
    );
  } else {
    const specific = /\b(student|freelance|salary|family|roommate|car|loan)\b/i.exec(text)?.[1];
    lines.push(
      `I can build a concrete split${specific ? ` for a ${specific} situation` : ''}, but I need your monthly take-home pay and fixed bills first.`,
    );
    lines.push(
      '- Start with the **50/30/20 rule**: **50% needs** (housing, food, utilities, transport), **30% wants**, **20% savings or debt**.',
      '- Send numbers like "I earn $4,500 and rent is $1,600" and I will do the arithmetic for you.',
    );
  }
  return lines.join('\n');
}

function buildSavingReply(facts, text) {
  const cur = facts.currency;
  const goal = facts.goal;
  const contribution = facts.contribution;
  const surplus =
    facts.income !== null && facts.expenses !== null ? facts.income - facts.expenses : null;
  const monthly = contribution ?? (surplus !== null && surplus > 0 ? surplus : null);
  const lines = [];

  if (goal && monthly && monthly > 0) {
    const months = Math.ceil(goal / monthly);
    lines.push(
      `**${formatMoney(goal, cur)} goal at ${formatMoney(monthly, cur)}/month**: about **${formatMonths(months)}** (${months} monthly deposits, ignoring interest).`,
    );
    if (facts.frequency === 'weekly') {
      lines.push(
        `That is roughly ${formatMoney(monthly / 4.33, cur)} a week if you prefer weekly transfers.`,
      );
    }
  } else if (goal && facts.durationMonths && facts.durationMonths > 0) {
    const required = goal / facts.durationMonths;
    lines.push(
      `To reach **${formatMoney(goal, cur)} in ${formatMonths(facts.durationMonths)}**, set aside about **${formatMoney(required, cur)} a month**${facts.income ? ` (${((required / facts.income) * 100).toFixed(1)}% of your ${formatMoney(facts.income, cur)} income)` : ''}.`,
    );
  } else if (goal) {
    lines.push(
      `For your **${formatMoney(goal, cur)}** target, tell me how much you can put aside each month or your deadline and I will work out the exact pace.`,
    );
  }

  if (surplus !== null) {
    const rate = facts.income > 0 ? (surplus / facts.income) * 100 : 0;
    lines.push(
      surplus > 0
        ? `Your current surplus is **${formatMoney(surplus, cur)}/month** (${rate.toFixed(1)}% savings rate)${contribution && contribution < surplus ? `, leaving ${formatMoney(surplus - contribution, cur)} extra each month` : ''}.`
        : `Your spending is **${formatMoney(-surplus, cur)} above** your income, so close that gap before setting a savings pace.`,
    );
  }

  if (/emergency/.test(text) || !goal) {
    const base = facts.expenses || facts.rent;
    if (base) {
      lines.push(
        `A 3 to 6 month emergency fund based on ${formatMoney(base, cur)} of ${facts.expenses ? 'expenses' : 'rent'} is **${formatMoney(base * 3, cur)} to ${formatMoney(base * 6, cur)}**.`,
      );
      if (monthly && monthly > 0) {
        lines.push(
          `At ${formatMoney(monthly, cur)}/month, the first ${formatMoney(base * 3, cur)} milestone takes about ${formatMonths((base * 3) / monthly)}.`,
        );
      }
    } else {
      lines.push(
        'For an emergency fund, aim for **3 to 6 months of essential expenses** in a separate high-yield savings account. Share your monthly essentials and I will calculate your target.',
      );
    }
  }

  if (!lines.length) {
    lines.push(
      'Give me a target amount and either a monthly contribution or a deadline, and I will calculate the exact savings plan.',
    );
  }
  if (/high[- ]yield|apy|account/i.test(text)) {
    lines.push(
      '- Compare **APY**, minimum balance rules and withdrawal speed before choosing an account.',
    );
  }
  return lines.join('\n');
}

function buildDebtReply(facts, text) {
  const cur = facts.currency;
  const debt = facts.debt;
  const rate = facts.ratePercent;
  const payment = facts.contribution;
  const lines = [];

  if (debt && payment && payment > 0) {
    if (rate && rate > 0) {
      const monthlyRate = rate / 100 / 12;
      const months =
        monthlyRate > 0
          ? Math.ceil(-Math.log(1 - (debt * monthlyRate) / payment) / Math.log(1 + monthlyRate))
          : Math.ceil(debt / payment);
      if (Number.isFinite(months) && debt * monthlyRate < payment) {
        lines.push(
          `**${formatMoney(debt, cur)} at ${rate}% APR with ${formatMoney(payment, cur)}/month**: about **${formatMonths(months)}** to clear, paying roughly ${formatMoney(payment * months - debt, cur)} in interest.`,
        );
      } else {
        lines.push(
          `At ${rate}% APR, a ${formatMoney(payment, cur)} payment does not cover the monthly interest (${formatMoney(debt * monthlyRate, cur)}). Increase the payment to at least ${formatMoney(Math.ceil(debt * monthlyRate + 1), cur)} to make progress.`,
        );
      }
    } else {
      lines.push(
        `At ${formatMoney(payment, cur)}/month with no interest assumed, ${formatMoney(debt, cur)} clears in **${formatMonths(debt / payment)}**. Share the APR for a realistic payoff date.`,
      );
    }
  } else if (debt) {
    lines.push(
      `You mentioned **${formatMoney(debt, cur)}** of debt. Add the APR and what you can pay monthly and I will compute the payoff timeline and interest cost.`,
    );
  }

  if (/avalanche|snowball|order|which debt|prioriti/i.test(text)) {
    lines.push(
      '- **Avalanche**: pay extra toward the highest APR first; saves the most interest.',
      '- **Snowball**: pay extra toward the smallest balance first; builds momentum.',
    );
  }
  if (facts.income && (debt || facts.expenses)) {
    const monthlyObligations = (debt && facts.contribution) || facts.expenses || 0;
    const dti = (monthlyObligations / facts.income) * 100;
    lines.push(
      `That is about **${dti.toFixed(1)}%** of your ${formatMoney(facts.income, cur)} monthly income${dti > 36 ? ', above the 36% guideline lenders prefer' : ', within the 36% guideline'}.`,
    );
  }
  if (!lines.length) {
    lines.push(
      'Two common payoff strategies:',
      '- **Avalanche**: extra payments go to the highest APR first, which saves the most interest.',
      '- **Snowball**: extra payments go to the smallest balance first, which builds momentum.',
      'Share your balances, APRs and monthly payoff budget and I will rank them and calculate the timeline.',
    );
  }
  return lines.join('\n');
}

function buildCreditReply(facts, text) {
  const cur = facts.currency;
  const lines = [];
  if (facts.debt && facts.limit && facts.limit > 0) {
    const util = (facts.debt / facts.limit) * 100;
    lines.push(
      `A **${formatMoney(facts.debt, cur)}** balance on a **${formatMoney(facts.limit, cur)}** limit is **${util.toFixed(1)}% utilization**.`,
    );
    if (util > 30) {
      const targetBalance = facts.limit * 0.3;
      lines.push(
        `To get under 30%, bring the reported balance down to **${formatMoney(targetBalance, cur)}**, a reduction of ${formatMoney(facts.debt - targetBalance, cur)}. Paying before the statement date lowers the reported figure.`,
      );
    } else {
      lines.push(
        'That is below the 30% guideline; paying in full each month still avoids interest entirely.',
      );
    }
  } else if (facts.percents.length) {
    const util = facts.percents[0];
    lines.push(
      `At **${util}% utilization**, ${util <= 30 ? 'you are within the common 30% guideline' : `you are ${(util - 30).toFixed(1)} points above the 30% guideline`}. Paying down balances or requesting a limit increase both lower the ratio.`,
    );
  } else {
    lines.push(
      'The biggest levers for a credit score are **payment history** and **credit utilization** (keep reported balances under 30% of limits).',
    );
    lines.push(
      'Share your balance and credit limit and I will calculate the exact payment needed to hit 30%.',
    );
  }
  if (/dispute|report|score drop|late payment/i.test(text)) {
    lines.push(
      '- Check your credit report for errors and set autopay for at least the minimum to avoid late marks.',
    );
  }
  return lines.join('\n');
}

function buildInvestReply(facts, _text) {
  const cur = facts.currency;
  const amount = facts.goal ?? facts.savings ?? facts.amounts[0]?.value ?? null;
  const years = facts.durationMonths ? facts.durationMonths / 12 : null;
  const rate = facts.ratePercent ?? 7;
  const lines = [];

  if (amount && years && years > 0) {
    const monthlyRate = rate / 100 / 12;
    const n = Math.round(years * 12);
    const future = amount * Math.pow(1 + monthlyRate, n);
    lines.push(
      `**${formatMoney(amount, cur)} invested for ${formatMonths(facts.durationMonths)} at ${rate}% annual return** grows to about **${formatMoney(future, cur)}** (assuming monthly compounding and no extra deposits). That is ${formatMoney(future - amount, cur)} of growth.`,
    );
    lines.push('Returns are never guaranteed, and this is educational math, not a recommendation.');
  } else if (amount && facts.contribution && facts.contribution > 0 && years) {
    const monthlyRate = rate / 100 / 12;
    const n = Math.round(years * 12);
    const grown =
      amount * Math.pow(1 + monthlyRate, n) +
      facts.contribution * ((Math.pow(1 + monthlyRate, n) - 1) / monthlyRate);
    const contributed = amount + facts.contribution * n;
    lines.push(
      `Starting with **${formatMoney(amount, cur)}** and adding **${formatMoney(facts.contribution, cur)}/month** for ${formatMonths(facts.durationMonths)} at ${rate}% could reach about **${formatMoney(grown, cur)}** (${formatMoney(contributed, cur)} contributed).`,
    );
  } else {
    lines.push(
      'For long-term investing, the main decisions are **time horizon**, **diversification** and **fees**. Broad, low-cost index funds are a common starting point for education goals.',
    );
    if (amount) {
      lines.push(
        `With ${formatMoney(amount, cur)} to start, tell me your time horizon and I will model a growth range.`,
      );
    } else {
      lines.push(
        'Tell me an amount and how many years you can leave it invested and I will run the numbers.',
      );
    }
  }
  lines.push(
    'I do not recommend specific stocks, crypto or products; talk to a licensed advisor for personal investment decisions.',
  );
  return lines.join('\n');
}

function buildCategoryReply(facts, text) {
  const lower = text.toLowerCase();
  const cur = facts.currency;
  const items = [
    {
      test: /latte|coffee|starbucks|dining|restaurant|takeout|lunch|dinner|snack|netflix|spotify|movie|game|concert|subscription|shopping|amazon|clothes/gi,
      type: 'want',
    },
    {
      test: /rent|mortgage|grocer|utilit|electric|water|internet|phone|bus|train|gas|commute|insurance|medicine|prescription|childcare/gi,
      type: 'need',
    },
    {
      test: /401\(k\)|ira|index fund|savings transfer|emergency fund|investment deposit/gi,
      type: 'savings',
    },
  ];
  const matched = items.find((item) => item.test.test(lower));
  const amount = facts.amounts[0]?.value ?? null;
  const noun =
    (text.match(
      /\b(latte|coffee|rent|groceries|netflix|subscription|uber|movie|gym|lunch|dinner|shopping|car|phone|insurance)\b/i,
    ) || [])[1] || 'that purchase';

  if (!matched) {
    return `Whether **${noun}** is a need or a want depends on your goals. Ask yourself whether it is required for housing, food, transport, healthcare or obligations. If you share the amount and how often it recurs, I can annualise the cost.`;
  }
  const lines = [
    `A **${noun}** is usually a **${matched.type}**${matched.type === 'want' ? ' (discretionary spending)' : matched.type === 'need' ? ' (essential)' : ' (future you)'}.`,
  ];
  if (amount) {
    if (facts.frequency === 'weekly') {
      lines.push(
        `At ${formatMoney(amount, cur)} a week, that is about **${formatMoney((amount * 52) / 12, cur)}/month** or **${formatMoney(amount * 52, cur)}/year**.`,
      );
    } else if (facts.frequency === 'yearly') {
      lines.push(
        `At ${formatMoney(amount, cur)} a year, that is **${formatMoney(amount / 12, cur)}/month**.`,
      );
    } else {
      lines.push(
        `At ${formatMoney(amount, cur)} each time, five times a week would be **${formatMoney((amount * 5 * 52) / 12, cur)}/month**; cutting it to once a week saves ${formatMoney((amount * 4 * 52) / 12, cur)}/month.`,
      );
    }
  }
  if (matched.type === 'want') {
    lines.push(
      'That does not mean removing it entirely: decide on a monthly "wants" cap that still includes it.',
    );
  }
  return lines.join('\n');
}

function buildMarketReply(marketContext, text) {
  const quotes = Array.isArray(marketContext?.data) ? marketContext.data : [];
  const condition = marketContext?.condition;
  const articles = Array.isArray(marketContext?.articles) ? marketContext.articles : [];
  const symbolMatch = text.toUpperCase().match(/\b(SPY|QQQ|AAPL|GOOGL|MSFT)\b/);
  const lines = [];

  if (quotes.length) {
    const show = symbolMatch ? quotes.filter((q) => q.symbol === symbolMatch[1]) : quotes;
    lines.push('**Latest tracked market snapshot** (not investment advice):');
    for (const q of (show.length ? show : quotes).slice(0, 5)) {
      const sign = q.changePercent >= 0 ? '+' : '';
      lines.push(
        `- **${q.symbol}**: ${formatMoney(q.price)} (${sign}${Number(q.changePercent).toFixed(2)}%)${q.lastUpdated ? `, ${q.lastUpdated} close` : ''}`,
      );
    }
    if (condition) lines.push(`${condition.label}: ${condition.summary}`);
  } else {
    lines.push(
      'Live market quotes are unavailable right now, so I cannot give you accurate prices.',
    );
  }

  if (articles.length && /news|headline|market/i.test(text)) {
    lines.push('**Recent headlines** (educational context only):');
    for (const article of articles.slice(0, 3)) {
      lines.push(`- ${article.title} (${article.source})`);
    }
  }
  lines.push(
    'Use these figures for context rather than timing decisions; I cannot recommend specific trades.',
  );
  return lines.join('\n');
}

/**
 * Amounts used by the arithmetic handler, with an optional currency symbol.
 * Only the digits are read back out, so the symbol never affects the maths.
 */
const ARITHMETIC_NUMBER = String.raw`(?:\$|S\$|€|£)?\s*\d{1,3}(?:,\d{3})+(?:\.\d+)?|(?:\$|S\$|€|£)?\s*\d+(?:\.\d+)?`;

const ARITHMETIC_OPERATORS = [
  { test: /^\s*(?:\+|plus|added to)\s*$/i, label: 'plus', apply: (a, b) => a + b },
  { test: /^\s*(?:-|minus|less|subtract(?:ed)?)\s*$/i, label: 'minus', apply: (a, b) => a - b },
  { test: /^\s*(?:\*|times|multiplied by)\s*$/i, label: 'times', apply: (a, b) => a * b },
  { test: /^\s*(?:divided by)\s*$/i, label: 'divided by', apply: (a, b) => a / b },
];

/** Read the numeric value out of a token such as "$1,600.50". */
function parseArithmeticAmount(token) {
  const digits = String(token || '')
    .replace(/,/g, '')
    .replace(/[^0-9.]/g, '');
  const value = Number(digits);
  return Number.isFinite(value) ? value : null;
}

/** Format a plain number without inventing a currency symbol. */
function formatPlainNumber(value) {
  return String(Math.round(value * 100) / 100);
}

/**
 * Answer straightforward arithmetic such as "what is 15% of 250" or
 * "$4,500 minus $1,600". These come up constantly in money conversations and
 * must never be refused, so they are answered before the out-of-scope check.
 * @returns {string|null} the reply, or null when the message is not arithmetic
 */
function buildArithmeticReply(text) {
  const cur = detectCurrency(text);
  // Only show a currency symbol when the question used one.
  const hasSymbol = /\$|€|£|\bSGD\b|\bUSD\b/i.test(text);
  const fmt = (value) => (hasSymbol ? formatMoney(value, cur) : formatPlainNumber(value));

  const percentOf = new RegExp(
    `(${ARITHMETIC_NUMBER})\\s*(?:%|percent)\\s*of\\s*(${ARITHMETIC_NUMBER})`,
    'i',
  ).exec(text);
  if (percentOf) {
    const percent = parseArithmeticAmount(percentOf[1]);
    const base = parseArithmeticAmount(percentOf[2]);
    if (percent !== null && base !== null) {
      const part = (base * percent) / 100;
      const rest = base - part;
      return [
        `**${percent}% of ${fmt(base)} is ${fmt(part)}.**`,
        `The remaining ${fmt(rest)} is the other ${(100 - percent).toFixed(percent % 1 ? 2 : 0)}%.`,
        'Use that split for tips, tax, interest on a balance, or any share of a larger amount.',
      ].join('\n\n');
    }
  }

  const expression = new RegExp(
    `(${ARITHMETIC_NUMBER})(\\s*(?:\\+|plus|added to|-|minus|less|subtract(?:ed)?|\\*|times|multiplied by|divided by)\\s*)(${ARITHMETIC_NUMBER})`,
    'i',
  ).exec(text);
  if (!expression) return null;

  const operator = ARITHMETIC_OPERATORS.find((candidate) => candidate.test.test(expression[2]));
  if (!operator) return null;

  const left = parseArithmeticAmount(expression[1]);
  const right = parseArithmeticAmount(expression[3]);
  if (left === null || right === null) return null;
  // A year range such as "2026-2027" is a subtraction in form, not in meaning.
  if (
    operator.label === 'minus' &&
    left >= 1900 &&
    left <= 2100 &&
    right >= 1900 &&
    right <= 2100
  ) {
    return null;
  }
  if (operator.label === 'divided by' && right === 0) return null;

  const result = operator.apply(left, right);
  if (!Number.isFinite(result)) return null;

  return [
    `**${fmt(left)} ${operator.label} ${fmt(right)} is ${fmt(result)}.**`,
    'Share your income, bills and targets and I can turn that into a budget or savings plan.',
  ].join('\n\n');
}

function buildOutOfScopeReply(text) {
  const cleaned = String(text || '')
    .replace(/[?!.,]+$/g, '')
    .replace(
      /^(can you|could you|please|tell me|what is|what's|who is|how do i|how do you|do you know)\s+/i,
      '',
    )
    .trim();
  const topic = cleaned.length > 90 ? `${cleaned.slice(0, 87)}...` : cleaned || 'that question';
  return `I am **FinBot**, a personal finance educator, so I cannot reliably answer "${topic}". I can help with budgeting, saving, debt, credit, investing concepts or interpreting market headlines instead. What money question is on your mind?`;
}

function buildGeneralReply(facts, text) {
  const lower = text.toLowerCase();
  const cur = facts.currency;
  const hasNumbers = facts.amounts.length > 0 || facts.percents.length > 0;
  const lines = [];

  if (hasNumbers) {
    const bits = [];
    if (facts.income) bits.push(`income ${formatMoney(facts.income, cur)}`);
    if (facts.expenses) bits.push(`spending ${formatMoney(facts.expenses, cur)}`);
    if (facts.goal) bits.push(`goal ${formatMoney(facts.goal, cur)}`);
    if (facts.debt) bits.push(`debt ${formatMoney(facts.debt, cur)}`);
    if (facts.percents.length) bits.push(`${facts.percents[0]}%`);
    lines.push(`I picked up ${bits.join(', ')} from your question.`);
  }

  if (/should i|afford|can i|worth it|good idea/i.test(lower)) {
    const amount = facts.amounts[0]?.value;
    if (facts.income && amount) {
      const pct = (amount / facts.income) * 100;
      lines.push(
        `That is **${pct.toFixed(1)}%** of your ${formatMoney(facts.income, cur)} monthly income. As a rule of thumb, keep discretionary one-off purchases under 1 to 2% of take-home pay and check whether it displaces savings or high-interest debt payments.`,
      );
    } else {
      lines.push(
        'A useful check: does it fit inside your wants budget without reducing savings or adding high-interest debt? Share your monthly income and the price and I will calculate the share.',
      );
    }
  } else if (/how much|how long|calculate|percentage|percent|ratio/i.test(lower)) {
    lines.push('Give me the amounts and timeframe and I will do the exact calculation for you.');
  } else {
    lines.push(
      'I can break this down with real numbers if you share a bit more detail, such as your monthly income, expenses, target amount or timeline.',
    );
  }
  if (isFollowUp(text) && lines.length) {
    lines[0] = `Building on our conversation, ${lines[0][0].toLowerCase()}${lines[0].slice(1)}`;
  }
  return lines.join('\n');
}

/**
 * Produce a question-specific offline reply using extracted numbers, profile
 * and conversation history. `marketContext` is optional and only used for
 * questions about live quotes or headlines.
 */
function generateDynamicResponse(message, context = {}, marketContext = null) {
  const text = String(message || '').trim();
  const lower = text.toLowerCase();
  const facts = collectFacts(text, context);

  if (
    /^\s*(hi|hello|hey|good (morning|afternoon|evening)|thanks|thank you|cheers)\b/i.test(lower)
  ) {
    if (/thank/.test(lower)) {
      return 'Happy to help. Ask me anything about budgeting, saving, debt, credit or investing concepts and I will work through your numbers.';
    }
    return 'Hi! Tell me what you want to work out, ideally with numbers (for example, "I earn $4,500, rent is $1,600, how should I split the rest?"), and I will calculate a plan.';
  }
  if (/who are you|what can you do|what is finbot|help me/i.test(lower) && text.length < 60) {
    return 'I am **FinBot**, an educational personal finance guide. I calculate budgets, savings timelines, debt payoff, credit utilization and investing growth from your own numbers. What would you like to work out?';
  }

  if (/\b(stock|market|quote|price|spy|qqq|aapl|googl|msft|headline|news)\b/i.test(lower)) {
    return buildMarketReply(marketContext, text);
  }

  const concept = findConcept(text);
  // A question that asks for a definition ("what is compound interest", "how
  // is it calculated") should be answered from the concept dictionary even
  // though it contains words like "calculate". The concept only steps aside
  // when the user is asking for their own numbers to be worked out.
  const definitional =
    /\b(what (is|are|was|does|do)\b|explain|definition|difference between|how (is|are|does|do) .{0,40}(work|calculated|computed|mean))/i.test(
      lower,
    );
  const personalComputation =
    /\b(how (do|can|should) i|how much (do|should|can) i|work out|help me|for me|budget for|plan (for|out)|split my|my (income|rent|debt|budget|savings|goal|emergency|credit))/i.test(
      lower,
    );
  const hasOwnFigures = facts.amounts.length > 0 || facts.percents.length > 0;
  if (concept && (definitional || !personalComputation || !hasOwnFigures)) {
    const parts = [concept.body];
    if (facts.amounts.length || facts.percents.length) {
      parts.push(
        `With your figures (${facts.amounts
          .slice(0, 2)
          .map((a) => formatMoney(a.value, facts.currency))
          .join(
            ', ',
          )}${facts.percents.length ? `, ${facts.percents[0]}%` : ''}), the same principle applies: plug your actual numbers in before deciding.`,
      );
    }
    parts.push(concept.action);
    return parts.join('\n\n');
  }

  if (/\b(budget|split|allocate|50\/30|50-30|needs vs wants|paycheck)\b/i.test(lower)) {
    return buildBudgetReply(facts, text);
  }
  if (/\b(save|saving|savings|goal|emergency fund|set aside|put aside|target)\b/i.test(lower)) {
    return buildSavingReply(facts, text);
  }
  if (
    facts.limit ||
    /\b(credit score|credit utilization|utilization|credit limit|credit report|credit history)\b/i.test(
      lower,
    )
  ) {
    return buildCreditReply(facts, text);
  }
  if (/\b(debt|owe|loan|payoff|avalanche|snowball|credit card balance|apr)\b/i.test(lower)) {
    return buildDebtReply(facts, text);
  }
  if (
    /\b(invest|compound|retirement|index fund|etf|portfolio|growth|interest rate)\b/i.test(lower)
  ) {
    return buildInvestReply(facts, text);
  }
  if (
    /\b(need or (a )?want|want or (a )?need|categor\w*|expense categor\w*|latte|coffee)\b/i.test(
      lower,
    )
  ) {
    return buildCategoryReply(facts, text);
  }
  if (concept) {
    return `${concept.title}: ${concept.body}\n\n${concept.action}`;
  }

  // Straightforward money arithmetic is answered rather than refused, so it
  // runs after the intent-specific branches but before the scope check.
  const arithmetic = buildArithmeticReply(text);
  if (arithmetic) return arithmetic;

  // Out-of-scope detection: questions that do not touch personal finance at all.
  const financeCue =
    /\b(money|cash|budget|save|saving|spend|spending|cost|price|debt|loan|credit|invest|interest|income|salary|rent|mortgage|tax|retirement|fund|expense|bill|financial|finance|worth|afford|dollar)\b|\$|s\$|€|£/i;
  if (!financeCue.test(lower)) {
    return buildOutOfScopeReply(text);
  }
  return buildGeneralReply(facts, text);
}

module.exports = {
  CONCEPTS,
  collectFacts,
  generateDynamicResponse,
  buildArithmeticReply,
  buildOutOfScopeReply,
  formatMoney,
  formatMonths,
};
