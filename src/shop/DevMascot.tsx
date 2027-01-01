export default function DevMascot({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 120" aria-hidden="true">
      <ellipse className="mascot-foot" cx="49" cy="110" rx="7.5" ry="4.2" />
      <ellipse className="mascot-foot" cx="71" cy="110" rx="7.5" ry="4.2" />
      <path className="mascot-cloak" d="M42 66C34 80 26 94 20 106C38 112 82 112 100 106C94 94 86 80 78 66Z" />
      <path className="mascot-hem" d="M23 101C40 106 80 106 97 101L100 106C82 112 38 112 20 106Z" />
      <path className="mascot-gap" d="M55 72L51 108H69L65 72Z" />
      <path
        className="mascot-hood"
        d="M60 16C76 16 90 28 92 46C94 60 88 72 76 76H44C32 72 26 60 28 46C29 40 30 36 26 31C22 26 17 25 13 26C18 18 30 16 40 20C46 17 53 16 60 16Z"
      />
      <path className="mascot-face" d="M38 52C38 39 48 31 60 31C72 31 82 39 82 52C82 65 72 73 60 73C48 73 38 65 38 52Z" />
      <ellipse className="mascot-eye" cx="51.5" cy="51" rx="4.6" ry="5.8" />
      <ellipse className="mascot-eye" cx="68.5" cy="51" rx="4.6" ry="5.8" />
      <path className="mascot-smile" d="M56 62Q60 65.5 64 62" />
      <path className="mascot-bow" d="M60 74C55 69 49 70 50 75C51 80 56 78 60 75C64 78 69 80 70 75C71 70 65 69 60 74Z" />
      <circle className="mascot-bow" cx="60" cy="74.5" r="2.4" />
    </svg>
  );
}
