import { testimonials } from '../lib/clinic';
import { revealDelay } from '../lib/reveal';

/** Patients' own words, marked by a pink line instead of boxes. */
export function TestimonialList() {
  return (
    <ul className="grid gap-x-16 gap-y-10 md:grid-cols-2">
      {testimonials.map((testimonial, index) => (
        <li
          key={testimonial.name}
          data-reveal
          style={revealDelay(index % 2, 120)}
          className="border-l-2 border-primary-600 pl-5 sm:pl-6"
        >
          <blockquote className="leading-relaxed text-neutral-800">{testimonial.quote}</blockquote>
          <p className="mt-4">
            <span className="font-semibold">{testimonial.name}</span>
            <span className="text-muted">, {testimonial.location}</span>
          </p>
        </li>
      ))}
    </ul>
  );
}
