import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { breadcrumbSchema } from '../lib/seo';
import { container } from '../lib/ui';
import { JsonLd } from './JsonLd';
import { Picture, type ImageName } from './Picture';

export interface Crumb {
  name: string;
  path: string;
}

/** Inner-page header: 3D dental picture, breadcrumb trail (with BreadcrumbList schema), the page's one h1, intro. */
export function PageHeader({
  crumbs,
  title,
  intro,
  art = 'art-tooth',
  children,
}: {
  crumbs: Crumb[];
  title: string;
  intro?: ReactNode;
  /** The 3D dental picture beside the title. */
  art?: ImageName;
  children?: ReactNode;
}) {
  const trail = [{ name: 'Home', path: '/' }, ...crumbs];
  return (
    <section className="relative overflow-hidden bg-surface">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(38rem_26rem_at_88%_50%,var(--color-primary-100),transparent_65%)]"
      />
      <div className={`${container} relative py-10 md:py-16`}>
        <JsonLd data={breadcrumbSchema(trail)} />
        <Picture
          name={art}
          alt=""
          sizes="(min-width: 1024px) 256px, (min-width: 768px) 192px, 80px"
          className="float-slow pointer-events-none absolute top-2 right-3 size-20 md:top-4 md:right-8 md:size-48 lg:size-64"
          imgClassName="size-full object-contain drop-shadow-[0_20px_20px_rgb(1_41_52/0.2)]"
        />
        <nav aria-label="Breadcrumb" className="relative pr-24 md:pr-60 lg:pr-0">
          <ol className="flex flex-wrap items-center gap-1 text-sm text-muted">
            {trail.map((crumb, index) => (
              <li key={crumb.path} className="flex items-center gap-1">
                {index > 0 && <ChevronRight size={14} aria-hidden="true" />}
                {index === trail.length - 1 ? (
                  <span aria-current="page" className="font-medium text-neutral-800">
                    {crumb.name}
                  </span>
                ) : (
                  <Link
                    to={crumb.path}
                    viewTransition
                    className="hover:text-primary-700 hover:underline"
                  >
                    {crumb.name}
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <h1 className="relative mt-5 max-w-3xl md:pr-56 lg:pr-0 text-[clamp(2rem,1.5rem+2.2vw,3.25rem)] leading-[1.08] font-extrabold tracking-[-0.03em]">
          {title}
        </h1>
        {intro && (
          <p className="relative mt-4 max-w-2xl md:pr-44 lg:pr-0 text-[clamp(1.05rem,1rem+0.3vw,1.2rem)] text-muted">
            {intro}
          </p>
        )}
        {children}
      </div>
    </section>
  );
}
