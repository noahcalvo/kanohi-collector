/** What went wrong, under the button or field it's about. */
export function ErrorLine({ message }: { message: string | null }) {
  // Always there, so a screen reader hears it when it comes.
  return (
    <p role="status" className={message ? "mt-2 text-sm text-rose-800" : "sr-only"}>
      {message}
    </p>
  );
}
