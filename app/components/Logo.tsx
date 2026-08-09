// Signature brand element: a small pin mark (circle body + flag/pin shape +
// amber dot) paired with a two-tone wordmark -- "Flow" in ink, "Pin" in the
// amber accent -- so the name itself carries the brand's two core ideas
// (tasks that flow through states, the ones you pin to keep in view).
export default function Logo({ size = "md" }: { size?: "sm" | "md" }) {
  const textSize = size === "sm" ? "text-lg" : "text-2xl";
  const iconSize = size === "sm" ? 22 : 28;

  return (
    <div className="flex items-center gap-2">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 32 32"
        aria-hidden="true"
      >
        <circle cx="16" cy="16" r="16" fill="#3E63DD" />
        <path
          d="M12 9 L21 9 L21 12 L18.2 14.5 L18.2 20 L20 22.5 L20 24 L12 24 L12 22.5 L13.8 20 L13.8 14.5 L11 12 Z"
          fill="white"
        />
        <circle cx="21.5" cy="10.5" r="3.2" fill="#F5A623" />
      </svg>
      <span className={`font-display font-bold ${textSize}`}>
        <span className="text-night-text">Flow</span>
        <span className="text-pin-500">Pin</span>
      </span>
    </div>
  );
}
