import { GRADER_LOGOS } from "@/lib/grades";

export function GraderMark({ grader }: { grader: string }) {
  const src = GRADER_LOGOS[grader];
  if (!src) {
    return <span className="grader-fallback">{grader.slice(0, 3)}</span>;
  }

  return (
    // Local logo files are served from /public.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={`grader-logo grader-logo-${grader.toLowerCase()}`}
      src={src}
      alt=""
      width={22}
      height={22}
    />
  );
}
