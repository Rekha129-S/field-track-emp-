export function Portrait({ name = "Employee", src = "", className = "" }: { name?: string; src?: string; className?: string }) {
  const letter = name.trim().charAt(0).toUpperCase() || "E";
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="" className={`rounded-full object-cover ${className}`} />
    );
  }
  return (
    <span
      className={`grid place-items-center rounded-full bg-[linear-gradient(145deg,#7aa7ff_0%,#2457e6_70%)] text-lg font-semibold text-white shadow-inner ${className}`}
      aria-hidden
    >
      {letter}
    </span>
  );
}
