/**
 * Longest Japanese strings (in characters) each exam slot is guaranteed to fit on one line at 360px.
 * Unit-tested against every catalog question (fitLimits.test.ts) and proven to fit in the browser
 * by e2e/questions.spec.ts, which renders strings of exactly these lengths at 360 and 412px.
 */
/** Above this a ChoiceGrid switches to one column. */
export const MAX_JA_TWO_COLUMN = 6;
/** One-column choice button at FitText min size. */
export const MAX_JA_ONE_COLUMN = 16;
/** Question prompt at FitText min size. */
export const MAX_JA_PROMPT = 11;
