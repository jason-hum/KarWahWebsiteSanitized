type OrderConfirmationCardProps = {
  orderNumber: string;
  nextStep?: string;
  title?: string;
  receivedLabel?: string;
  showCheckmark?: boolean;
};

export function OrderConfirmationCard({
  orderNumber,
  nextStep = "We are preparing your order. You will receive timing and invoice details next.",
  title = "Order received",
  receivedLabel = "Order received",
  showCheckmark = true,
}: OrderConfirmationCardProps) {
  return (
    <section aria-live="polite">
      <p>{receivedLabel} • #{orderNumber}</p>
      <p>{nextStep}</p>

      <div className="confirm-card" role="status">
        {showCheckmark && (
          <div className="checkmark" aria-hidden>
            <svg viewBox="0 0 24 24">
              <path d="M5 13.5 10 18l9-12" />
            </svg>
          </div>
        )}
        <div>
          <strong>{title}</strong>
          <div>{nextStep}</div>
        </div>
      </div>
    </section>
  );
}

