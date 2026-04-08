"use client";

interface SaveButtonProps {
  isSaved: boolean;
  onToggle: () => void;
}

export default function SaveButton({ isSaved, onToggle }: SaveButtonProps) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      aria-label={isSaved ? "Unsave recipe" : "Save recipe"}
      className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full bg-black/35 backdrop-blur-md shadow-[0_2px_12px_rgba(0,0,0,0.35)] transition-all active:scale-90 hover:bg-black/45"
    >
      {isSaved ? (
        <svg
          className="h-7 w-7 text-orange-500 drop-shadow-lg"
          viewBox="0 0 24 24"
          fill="currentColor"
        >
          <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
        </svg>
      ) : (
        <svg
          className="h-7 w-7 text-white drop-shadow-lg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21.75 8.25c0-3.15-2.58-5.25-5.437-5.25A5.5 5.5 0 0012 5.052 5.5 5.5 0 007.688 3C4.86 3 2.25 5.1 2.25 8.25c0 7.22 9.75 12.75 9.75 12.75S21.75 15.47 21.75 8.25z"
          />
        </svg>
      )}
    </button>
  );
}
