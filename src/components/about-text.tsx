import type { Dictionary } from "@/i18n/dictionary";

/** Why the site was made, and a line from the one who made it. */
export function AboutText({ text }: { text: Dictionary["about"] }) {
  return (
    <>
      {text.body.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      <figure className="saying">
        <blockquote>{text.quote}</blockquote>
        <figcaption>{text.by}</figcaption>
      </figure>
    </>
  );
}

/** What happens to a letter. Shown in a popup and on its own page. */
export function PrivacyText({ text }: { text: Dictionary["privacy"] }) {
  return text.sections.map((section) => (
    <section key={section.heading}>
      <h3>{section.heading}</h3>
      {section.body.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
    </section>
  ));
}

/** Where someone else is listening. Only on the privacy page. */
export function SupportText({ text }: { text: Dictionary["support"] }) {
  return (
    <>
      <p>{text.body}</p>
      <a href="tel:1323" className="call">
        <span>{text.hotline}</span>
        <strong>1323</strong>
      </a>
      <p>
        {text.dangerBefore}
        <a href="tel:1669">1669</a>
        {text.dangerAfter}
      </p>
      <p>
        {text.elsewhereBefore}
        <a href="https://findahelpline.com/" rel="noreferrer">
          findahelpline.com
        </a>
        {text.elsewhereAfter}
      </p>
    </>
  );
}
