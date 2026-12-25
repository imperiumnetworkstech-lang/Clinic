/**
 * The site's signature: a row of teeth growing out of a pink "gum" section. `lower` stands on the
 * section below it, `upper` hangs from the section above. Decorative, so it takes no space and
 * screen readers skip it. Rendered by marketing/website-art/art.py.
 */
export function TeethRow({ jaw }: { jaw: 'lower' | 'upper' }) {
  return <div aria-hidden="true" className={`teeth-row teeth-row-${jaw}`} />;
}
