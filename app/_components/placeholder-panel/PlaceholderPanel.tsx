/** A dashed box standing in for a part of a page that isn't built yet. */
export const PlaceholderPanel = ({ message }: { message: string }) => (
  <p className="rounded-lg border border-dashed border-black/15 px-4 py-16 text-center text-sm text-zinc-500 dark:border-white/20 dark:text-zinc-400">
    {message}
  </p>
)
