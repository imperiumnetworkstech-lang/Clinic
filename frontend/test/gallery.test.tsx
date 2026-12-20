import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BeforeAfter } from '../app/components/BeforeAfter';
import { WorkVideos } from '../app/components/WorkVideos';
import { galleryCount, galleryGroupFor, galleryGroups } from '../app/lib/gallery';
import { getTreatment } from '../app/lib/treatments';

describe('smile gallery', () => {
  it('lists each case once and links only to real treatments', () => {
    const ids = galleryGroups.flatMap((group) => group.cases.map((item) => item.id));
    expect(new Set(ids).size).toBe(galleryCount);
    for (const group of galleryGroups) {
      for (const slug of group.treatments) expect(getTreatment(slug)).toBeDefined();
    }
    expect(galleryGroupFor('dentures')?.id).toBe('full-smiles');
    expect(galleryGroupFor('tooth-jewellery')).toBeUndefined();
  });

  it('pairs the before and after photo of the same case', () => {
    for (const { id, before, after } of galleryGroups.flatMap((group) => group.cases)) {
      expect([before, after]).toEqual([`result-${id}-before`, `result-${id}-after`]);
    }
  });

  it('shows the whole before photo next to the whole after photo', () => {
    const item = galleryGroups[0]?.cases[0];
    if (!item) throw new Error('No gallery cases');
    render(<BeforeAfter item={item} subject="Smile makeovers" />);
    expect(screen.getByAltText(/before treatment/i)).toHaveAttribute('width', '720');
    expect(screen.getByAltText(/after treatment/i)).toHaveAttribute('width', '720');
    expect(screen.getByText('Before')).toBeInTheDocument();
    expect(screen.getByText('After')).toBeInTheDocument();
  });
});

describe('work videos', () => {
  it('are muted, load nothing up front and each have a labelled play button', () => {
    const { container } = render(<WorkVideos />);
    const videos = [...container.querySelectorAll('video')];
    expect(videos).toHaveLength(7);
    for (const video of videos) {
      expect(video.muted).toBe(true);
      expect(video).toHaveAttribute('preload', 'none');
    }
    expect(screen.getAllByRole('button', { name: /^play .*before and after/i })).toHaveLength(7);
  });
});
