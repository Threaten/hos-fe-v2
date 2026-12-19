import { plainText, type CmsRichText } from "@/app/components/CmsText";

/** A CMS rich text as plain paragraphs, in the site's reading style */
export default function Prose({ value, className = "" }: { value: CmsRichText; className?: string }) {
  const paras = plainText(value).split(/\n+/).map((p) => p.trim()).filter(Boolean);
  if (!paras.length) return null;
  return (
    <div className={`rs-prose ${className}`}>
      {paras.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}
