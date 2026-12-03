const JA_RUN = /([\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー〜々]+)/u;

/** Mixed Spanish/Japanese prose: lines may break between words, never inside a Japanese word. */
export function JaNoWrap({ text }: { text: string }) {
  return text.split(JA_RUN).map((part, i) =>
    i % 2 === 1 ? (
      <span key={i} lang="ja" className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  );
}
