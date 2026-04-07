"use client";

interface VideoCardProps {
  id: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
  isActive: boolean;
}

export default function VideoCard({
  id,
  title,
  channelTitle,
  thumbnail,
  isActive,
}: VideoCardProps) {
  const embedUrl = `https://www.youtube.com/embed/${id}?autoplay=1&mute=0&loop=1&playlist=${id}&controls=1&modestbranding=1&rel=0&playsinline=1`;

  return (
    <div className="relative h-[100dvh] w-full snap-start snap-always flex items-center justify-center bg-black">
      {isActive ? (
        <iframe
          src={embedUrl}
          className="absolute inset-0 w-full h-full"
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          title={title}
        />
      ) : (
        <img
          src={thumbnail}
          alt={title}
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}

      {/* Bottom gradient + info */}
      <div className="absolute bottom-0 left-0 right-0 z-20 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-5 pb-8 pt-16 pointer-events-none">
        <p className="text-white text-base font-semibold leading-tight line-clamp-2 drop-shadow-lg">
          {decodeHTMLEntities(title)}
        </p>
        <p className="text-white/70 text-sm mt-1 drop-shadow-lg">
          {channelTitle}
        </p>
      </div>
    </div>
  );
}

function decodeHTMLEntities(text: string): string {
  const map: Record<string, string> = {
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&#39;": "'",
    "&#x27;": "'",
    "&#x2F;": "/",
  };
  return text.replace(/&(?:#x?[0-9a-f]+|[a-z]+);/gi, (match) => map[match] ?? match);
}
