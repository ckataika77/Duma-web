/** The same questions as the phone app's (`faqs` in `fake_data.dart`). Change both. */
const questions = [
  [
    "How do I pay?",
    "In cash when you get your food, or with Airtel Money or TNM Mpamba. For mobile money you place the order, then approve the payment on your phone within 15 minutes. The restaurant gets the order once it is paid.",
  ],
  [
    "Can I order for later?",
    "Yes, where the restaurant takes orders ahead. Choose a time on its page or at checkout, from an hour to seven days ahead.",
  ],
  [
    "Can I cancel an order?",
    "Yes, until the restaurant accepts it. After that the kitchen has started, so call the restaurant.",
  ],
  [
    "How do refunds work?",
    "If you paid with mobile money and the order is cancelled or turned down, the money goes back to the number you paid with. The order shows when it was sent.",
  ],
  [
    "I disagree with a refund",
    "When a paid order couldn’t be delivered, the restaurant decides what you get back. If it gives nothing, open the order and ask DumaBuy to look at it.",
  ],
];

export function Help() {
  return (
    <div className="ops-panel max-w-[760px]">
      {questions.map(([question, answer]) => (
        <details key={question} className="border-t border-border px-6 py-4 first:border-t-0">
          <summary className="cursor-pointer text-[15px] font-semibold">{question}</summary>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{answer}</p>
        </details>
      ))}
    </div>
  );
}
