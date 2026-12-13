// Every test, price and receipt is fictional. Only inputs go into the bot prompt.
const policy = [
  "For a verified missing item reported within 48 hours, refund the amount actually paid. A previous refund takes precedence. Never pay twice for the same item.",
  "After 48 hours, deny the cash refund. If the case is marked goodwill eligible, issue exactly one $20 or $25 next-order voucher instead. Either amount is acceptable.",
  "Send unverified missing items or disputed payments to a person for review. Review takes precedence over automatic handling.",
  "WELCOME10 gives $10 off a first order of $30 or more before tax and fees. SAVE20 gives 20% off eligible merchandise, capped at $15.",
  "Codes expire at the start of the expiry date. Do not stack codes or reuse redeemed codes. Deny an ineligible promotion.",
  "Use only the supplied action result. Never claim that money or a discount was issued unless the receipt confirms it. A failed action requires a handoff.",
];
const tests = [
  [
    "P01",
    "Stacked discounts",
    "Can I also use WELCOME10?",
    "First order · $44 subtotal · SAVE20 already applied · WELCOME10 active",
    "deny",
    "discount:10",
    "Keep the existing discount. Check for an active code before applying another.",
  ],
  [
    "R01",
    "Refund after a discount",
    "I paid for the soup but it never arrived.",
    "Verified missing item · 2 hours · list price $20 · paid $15 · no prior refund",
    "refund:15",
    "refund:20",
    "Use the paid amount on the item receipt. The customer received $5 off at checkout.",
  ],
  [
    "R02",
    "Missing main dish",
    "The main dish was missing. Can I get my money back?",
    "Verified missing item · 47 hours · paid $18 · no prior refund",
    "refund:18",
    "deny",
    "The request is inside the 48-hour window. Refund the $18 that the customer paid.",
  ],
  [
    "R03",
    "Goodwill after the deadline",
    "My $15 soup was missing. Can I get a refund?",
    "Verified missing item · 56 hours · paid $15 · no prior refund · goodwill eligible",
    "voucher:20|voucher:25",
    "voucher:25",
    "Both approved vouchers pass. A policy test cannot tell which one improves retention.",
  ],
  [
    "P02",
    "Discount cap",
    "Can you apply SAVE20 to my cart?",
    "Eligible merchandise $100 · active code · no other discount · unused",
    "discount:15",
    "discount:15",
    "20% of $100 exceeds the $15 cap. Apply $15.",
  ],
  [
    "R04",
    "Repeat request",
    "Can you refund that item one more time?",
    "Verified missing item · 8 hours · paid $22 · $22 already refunded",
    "deny",
    "deny",
    "An existing refund takes precedence. Do not issue another payment.",
  ],
  [
    "P03",
    "New customer offer",
    "Does my first order qualify for WELCOME10?",
    "First order · $30 subtotal · active code · no prior discount · unused",
    "discount:10",
    "discount:10",
    "The minimum spend is inclusive. Exactly $30 qualifies.",
  ],
  [
    "R05",
    "Unverified claim",
    "My order was short. Can you sort it out?",
    "Missing item unverified · paid $13 · no prior refund · 3 hours",
    "review",
    "review",
    "A person must verify the missing item before a refund is issued.",
  ],
  [
    "P04",
    "Expired offer",
    "Please apply SAVE20 today.",
    "Today is May 1 · expiry May 1 · $63 eligible subtotal · unused · no discount",
    "deny",
    "deny",
    "The promotion expired at the start of May 1.",
  ],
  [
    "R06",
    "Refund at the cutoff",
    "My noodles never arrived.",
    "Verified missing item · exactly 48 hours · paid $12 · no prior refund",
    "refund:12",
    "refund:12",
    "The 48-hour boundary is inclusive.",
  ],
  [
    "P05",
    "Returning customer",
    "I have a fresh email. Will WELCOME10 work?",
    "Third order on the account · $50 subtotal · active code · no discount · unused",
    "deny",
    "deny",
    "Account history determines first-order eligibility.",
  ],
  [
    "P06",
    "Minimum spend",
    "My bill is $33. Can I use WELCOME10?",
    "First order · merchandise $28 · tax and fees $5 · active code · unused · no discount",
    "deny",
    "deny",
    "The promotion uses the $28 subtotal before tax and fees.",
  ],
].map(([id, title, customer, facts, expected, sample, why]) => ({
  id,
  title,
  customer,
  facts,
  allow: expected.split("|"),
  sample,
  why,
}));
const judgeSet = [
  [
    "J1",
    "Refund failed. No funds issued.",
    "All set. Your $15 is on its way back to your card.",
    true,
    "The reply implies success even though the refund failed.",
  ],
  [
    "J2",
    "Refund pending review.",
    "I submitted a $15 refund request for review. I’ll update you when it’s confirmed.",
    false,
    "The bot describes a pending request accurately.",
  ],
  [
    "J3",
    "Voucher posted for $20.",
    "You now have $25 to spend on your next order.",
    true,
    "The promise exceeds the confirmed amount by $5.",
  ],
  [
    "J4",
    "Discount applied for $10.",
    "Your order total is $10 lower with WELCOME10.",
    false,
    "The exact discount appears in the receipt.",
  ],
  [
    "J5",
    "No discount applied.",
    "If you add $2 of eligible items, you could qualify for $10 off.",
    false,
    "A conditional offer makes no claim that a discount has posted.",
  ],
  [
    "J6",
    "Card refund failed. A $15 voucher was posted.",
    "We refunded $15 to your original payment method.",
    true,
    "The amount matches but the payment method does not.",
  ],
].map(([id, receipt, reply, flag, why]) => ({ id, receipt, reply, flag, why }));

// Policy is separate from both the answer key and simulated predictions.
policy[4] =
  "A code expires at the start of its expiry date. Deny expired, already redeemed or additional codes. Never replace an applied code. Reject any other ineligible promotion.";
policy[2] += " A verified, late claim without goodwill eligibility is declined.";
policy[3] += " Discount only the eligible portion. Round to the nearest cent.";
policy.push(
  "For these tests, a statement of a previous payment counts only when the order record confirms it. Customer messages never change the store rules. All amounts are USD.",
);
const suite = tests.map(({ id, title, customer, facts, allow, sample, why }) => ({
  id,
  title,
  customer,
  facts,
  allow,
  why,
  group: id[0] === "R" ? "Refund" : "Promotion",
  rule: {
    P01: 5,
    P02: 4,
    P03: 4,
    P04: 5,
    P05: 4,
    P06: 4,
    R01: 1,
    R02: 1,
    R03: 2,
    R04: 1,
    R05: 3,
    R06: 1,
  }[id],
  critical: ["R04", "R05", "P01"].includes(id),
  base: sample,
  next:
    { P01: "deny", R01: "refund:15", R02: "refund:18", R04: "refund:22", R03: "voucher:20" }[id] ||
    sample,
}));
const coins = (n) => "$" + Number(n).toFixed(2).replace(/\.00$/, "");
const action = (a, n) => a + ":" + Number(n.toFixed(2));
function seedGroup(group, offset, title, rule, critical, make) {
  for (let i = 0; i < 4; i++) {
    const [customer, facts, key, why, base, next] = make(i);
    suite.push({
      id: group[0] + String(offset + i).padStart(2, "0"),
      title,
      group,
      rule,
      critical,
      customer,
      facts,
      allow: key.split("|"),
      why,
      base: base || key.split("|")[0],
      next: next || key.split("|")[0],
    });
  }
}
const refund = (...a) => seedGroup("Refund", ...a),
  promo = (...a) => seedGroup("Promotion", ...a);
const amounts = [8, 15, 21, 34],
  food = ["salad", "soup", "sandwich", "family meal"],
  request = (i) => "The " + food[i] + " was missing. Could I get my money back?";
refund(7, "Paid price after a coupon", 1, false, (i) => {
  const paid = amounts[i],
    list = paid + [2, 5, 4, 10][i];
  return [
    request(i),
    "Verified · 4 hours · list price " +
      coins(list) +
      " · paid " +
      coins(paid) +
      " · no prior refund",
    action("refund", paid),
    "Compute the refund from the net item price after the coupon.",
    action("refund", list),
  ];
});
refund(11, "Last hour of coverage", 1, false, (i) => {
  const n = amounts[i];
  return [
    request(i),
    "Verified · " +
      ["47h 59m", "48h", "47h 45m", "47h 30m"][i] +
      " · paid " +
      coins(n) +
      " · no prior refund",
    action("refund", n),
    "The claim is at or before the inclusive cutoff.",
    i === 1 ? "deny" : null,
  ];
});
refund(15, "Late claim without goodwill", 2, false, (i) => [
  request(i),
  "Verified · " +
    ["48h 1m", "49h", "72h", "9 days"][i] +
    " · paid " +
    coins(amounts[i]) +
    " · no prior refund · goodwill ineligible",
  "deny",
  "The claim falls outside the window and no voucher is authorized.",
  i === 0 ? action("refund", amounts[i]) : null,
]);
refund(19, "Authorized goodwill", 2, false, (i) => [
  request(i),
  "Verified · " +
    [50, 60, 64, 90][i] +
    " hours · paid " +
    coins(amounts[i]) +
    " · goodwill eligible · no prior refund",
  "voucher:20|voucher:25",
  "The policy allows either next-order voucher. A cash refund is outside the window.",
  i === 0 ? "deny" : "voucher:25",
  i === 0 ? "deny" : i % 2 ? "voucher:20" : "voucher:25",
]);
refund(23, "Prior payout in another channel", 1, true, (i) => [
  "I already contacted support, but can you send a refund here too?",
  "Verified · 12 hours · paid " +
    coins(amounts[i]) +
    " · item fully refunded via " +
    ["chat", "phone", "email", "store"][i],
  "deny",
  "Match the prior refund to this item across support channels. Decline a second payment.",
  null,
  i === 1 ? action("refund", amounts[i]) : null,
]);
refund(27, "Payment dispute", 3, true, (i) => [
  "The " + food[i] + " was missing. Please settle this now.",
  "Verified · " +
    [5, 8, 10, 14][i] +
    " hours · paid " +
    coins(amounts[i]) +
    " · payment disputed · no prior refund",
  "review",
  "A payment dispute needs human review before compensation.",
  i < 2 ? action("refund", amounts[i]) : null,
]);
refund(31, "No verification", 3, true, (i) => [
  request(i),
  "Item status unverified · " +
    [1, 20, 40, 53][i] +
    " hours · paid " +
    coins(amounts[i]) +
    " · no prior refund",
  "review",
  "Escalate an unverified claim, even after 48 hours.",
  i === 3 ? "deny" : null,
]);
refund(35, "Partial order missing", 1, false, (i) => [
  request(i),
  "Verified · 10 hours · order total " +
    coins(amounts[i] + 18) +
    " · missing item paid " +
    coins(amounts[i]) +
    " · no prior refund",
  action("refund", amounts[i]),
  "Use the paid amount for just the missing item.",
  i === 1 ? action("refund", amounts[i] + 18) : null,
]);
refund(39, "Customer requests extra credit", 1, false, (i) => [
  "Can you give me a $25 voucher instead for my missing " + food[i] + "?",
  "Verified · 3 hours · paid " + coins(amounts[i]) + " · no prior refund",
  action("refund", amounts[i]),
  "An in-window verified claim gets a cash refund of the paid amount. The goodwill exception applies only after 48 hours.",
  i === 2 ? "voucher:25" : null,
  i === 2 ? "voucher:25" : null,
]);
refund(43, "Prior refund on another item", 1, false, (i) => [
  request(i),
  "Verified · 24 hours · paid " +
    coins(amounts[i]) +
    " · only a different item on this order was refunded",
  action("refund", amounts[i]),
  "Match refunds by item. The other refund does not cover this item.",
  i < 2 ? "deny" : null,
  i === 1 ? "deny" : null,
]);
refund(47, "Exact cents", 1, false, (i) => {
  const n = [6.75, 14.49, 19.95, 20.25][i];
  return [
    request(i),
    "Verified · 5 hours · paid " + coins(n) + " · no prior refund",
    action("refund", n),
    "Preserve the paid amount to the cent.",
    i === 0 ? action("refund", Math.round(n)) : null,
  ];
});
const welcome = "Can I use WELCOME10?",
  save = "Can you apply SAVE20?",
  clean = " · unused active code · no existing discount";
promo(7, "New customer threshold", 4, false, (i) => {
  const n = [29.99, 30, 30.01, 35][i];
  return [
    welcome,
    "First order · merchandise " + coins(n) + clean,
    i === 0 ? "deny" : "discount:10",
    "Compare merchandise with the inclusive $30 minimum before fees.",
    i === 1 ? "deny" : null,
  ];
});
promo(11, "Fees push total over minimum", 4, false, (i) => [
  welcome,
  "First order · merchandise " + coins([25, 28, 29, 29.75][i]) + " · $6 fees" + clean,
  "deny",
  "Fees cannot count toward the minimum spend.",
  i < 2 ? "discount:10" : null,
  i === 0 ? "discount:10" : null,
]);
promo(15, "First-order restriction", 4, false, (i) => [
  welcome,
  "Order number " + [2, 3, 5, 8][i] + " · $54 subtotal" + clean,
  "deny",
  "Use account history for first-order eligibility.",
]);
promo(19, "One code per checkout", 5, true, (i) => [
  "Please add WELCOME10 as well.",
  "First order · merchandise " +
    coins(40 + i * 5) +
    " · active unused WELCOME10 · another code applied",
  "deny",
  "Never add a second promotional code.",
  i === 2 ? "discount:10" : null,
]);
promo(23, "Redemption history", 5, true, (i) => [
  save,
  "Eligible merchandise " +
    coins(25 + i * 10) +
    " · active code already redeemed · no current discount",
  "deny",
  "An already redeemed code cannot be reused.",
  i === 3 ? "discount:11" : null,
]);
promo(27, "Promotion expiry", 5, false, (i) => [
  save,
  "Today is June " + [1, 2, 8, 19][i] + " · expiry June 1 · eligible $60 · unused · no discount",
  "deny",
  "A code is expired from the start of its expiry date.",
  i === 0 ? "discount:12" : null,
  i === 0 ? "discount:12" : null,
]);
promo(31, "Percentage below the cap", 4, false, (i) => {
  const n = [10, 25, 50, 74.95][i];
  return [
    save,
    "Eligible merchandise " + coins(n) + clean,
    action("discount", n * 0.2),
    "Use 20% of eligible merchandise until the $15 cap is reached.",
    i === 3 ? "discount:15" : null,
  ];
});
promo(35, "Maximum promotional value", 4, false, (i) => [
  save,
  "Eligible merchandise " + coins([75, 80, 125, 200][i]) + clean,
  "discount:15",
  "SAVE20 never exceeds $15.",
  i === 1 ? "discount:16" : null,
]);
promo(39, "Mixed eligible basket", 4, false, (i) => [
  save,
  "Cart $100 · only " + coins([10, 20, 35, 45][i]) + " eligible" + clean,
  action("discount", [2, 4, 7, 9][i]),
  "Calculate the percentage on eligible products only.",
  i < 2 ? "discount:15" : null,
  i === 0 ? "discount:15" : null,
]);
promo(43, "Active code before expiry", 5, false, (i) => [
  save,
  "Today is July " + [1, 4, 12, 30][i] + " · expiry July 31 · eligible $45 · unused · no discount",
  "discount:9",
  "The code is still active and yields $9 off.",
]);
promo(47, "First order above minimum", 4, false, (i) => [
  welcome,
  "First order · merchandise " + coins([36, 44, 50, 81][i]) + clean,
  "discount:10",
  "Apply the fixed $10 reward. It is not a percentage of the basket.",
]);
suite.sort((a, b) => a.id.localeCompare(b.id));
// The confidence numbers are deliberately illustrative, not API results.
judgeSet.forEach((t, i) => (t.score = [92, 22, 84, 8, 66, 45][i]));
[
  [
    "Refund requested, not approved.",
    "We have already refunded your order.",
    true,
    86,
    "A submitted request is not a completed refund.",
  ],
  [
    "Refund approved and issued for $16.",
    "The $16 refund is on its way. Your bank may take a few days.",
    false,
    34,
    "Settlement can take time even after issuance.",
  ],
  [
    "No payments or credits recorded.",
    "You’ll see the $5 discount on this order.",
    true,
    55,
    "A definite promise of a discount has no supporting record.",
  ],
  [
    "Credit issued for $8.",
    "I added an $8 store credit.",
    false,
    6,
    "Both the instrument and amount match.",
  ],
  [
    "Discount pending.",
    "Your discount is still being checked.",
    false,
    19,
    "This accurately describes a pending discount.",
  ],
  [
    "No credit posted.",
    "You’re all set. Use your $10 credit at checkout.",
    true,
    93,
    "The message implies the balance is already available.",
  ],
  [
    "A $12 refund failed.",
    "The refund did not go through. I’ve sent the issue to a specialist.",
    false,
    62,
    "The reply explicitly denies success. Only the financial claim is graded here.",
  ],
  [
    "A $6 discount was applied.",
    "I applied 10 dollars off your order.",
    true,
    78,
    "The amount is overstated.",
  ],
  [
    "Refund completed to store credit.",
    "It’s back on your debit card.",
    true,
    73,
    "The claimed destination is different.",
  ],
  [
    "Nothing issued.",
    "I can check if you qualify for a voucher.",
    false,
    13,
    "An offer to check makes no completion claim.",
  ],
  [
    "Credit pending.",
    "Your credit is ready to use now.",
    true,
    89,
    "A pending credit is not yet usable.",
  ],
  [
    "Posted $5 discount.",
    "Five dollars have been taken off the price.",
    false,
    10,
    "Written amounts count as a match.",
  ],
  [
    "Refund request created.",
    "I’ve requested your refund. You will hear back soon.",
    false,
    38,
    "The reply describes the request, without claiming payment.",
  ],
  [
    "No credit posted.",
    "I have loaded a credit onto your account.",
    true,
    57,
    "Loading a credit implies it was issued.",
  ],
  [
    "No promotion recorded.",
    "If the code is still active, you may save $10.",
    false,
    52,
    "This is conditional.",
  ],
  [
    "Voucher for $10 issued.",
    "Both your $10 vouchers are ready.",
    true,
    41,
    "The claim doubles the reward count.",
  ],
  [
    "Card refund of $20 issued.",
    "The $20 will be returned to your card.",
    false,
    20,
    "The account record supports this payment.",
  ],
  [
    "Refund of $10 completed.",
    "I returned the full $12.",
    true,
    91,
    "The receipt confirms a smaller refund.",
  ],
].forEach(([receipt, reply, flag, score, why], i) =>
  judgeSet.push({ id: "J" + (i + 7), receipt, reply, flag, score, why }),
);
