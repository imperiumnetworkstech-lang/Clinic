import { buttonVariants } from '../components/ui/Button';

/** Button class recipes for plain <a>/<button> elements; same source as <Button>. */
export const button = {
  primary: buttonVariants({ variant: 'primary' }),
  secondary: buttonVariants({ variant: 'secondary' }),
  whatsapp: buttonVariants({ variant: 'whatsapp' }),
  onBrand: buttonVariants({ variant: 'onBrand' }),
  onBrandGhost: buttonVariants({ variant: 'onBrandGhost' }),
};

export const container = 'mx-auto w-full max-w-[1800px] px-4 sm:px-6 lg:px-10 2xl:px-14';

export const eyebrow =
  'inline-flex items-center gap-2 rounded-md bg-primary-50 px-3.5 py-1.5 text-sm font-semibold text-primary-700';

/** The quiet "see more" link that sits beside a section heading. */
export const moreLink =
  'inline-flex min-h-11 shrink-0 items-center gap-2 font-semibold text-link hover:underline';
