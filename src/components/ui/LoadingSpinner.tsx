export default function LoadingSpinner() {
  return (
    <span
      aria-hidden='true'
      className='block size-9 shrink-0 rounded-full border-[3px] border-accent/25 border-t-accent motion-safe:animate-spin'
    />
  );
}
