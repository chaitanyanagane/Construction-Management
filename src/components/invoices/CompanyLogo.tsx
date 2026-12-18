import Image from "next/image";

/** Render the uploaded organization logo in printable headers. */
export function CompanyLogo({ src }: { src: string | null }) {
  return src ? (
    <Image
      unoptimized
      src={src}
      width={96}
      height={56}
      alt="Company logo"
      className="mb-2 h-14 w-24 object-contain object-left"
    />
  ) : null;
}
