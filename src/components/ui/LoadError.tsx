interface Props {
  title: string;
  /** Where "Try again" goes. A full page load, so the data is requested afresh. */
  retryHref?: string;
  onRetry?: () => void;
}

const action = "eyebrow mt-6 inline-flex min-h-12 items-center border border-current px-7 text-forest transition-colors hover:bg-forest/5";

/** Shown where listings would be when the database cannot be reached. */
export function LoadError({ title, retryHref, onRetry }: Props) {
  return (
    <div role="alert" className="border-y border-line py-16 text-center">
      <h3 className="text-3xl">{title}</h3>
      <p className="mx-auto mt-3 max-w-md text-stone">This is usually temporary. Please try again in a moment.</p>
      {onRetry ? (
        <button type="button" onClick={onRetry} className={action}>Try again</button>
      ) : (
        <a href={retryHref} className={action}>Try again</a>
      )}
    </div>
  );
}
