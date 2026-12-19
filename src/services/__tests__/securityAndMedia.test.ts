import { describe, it, expect } from 'vitest';
import { normalizeMediaLink } from '../linkNormalizer';
import { isTrustedOtaUrl } from '../otaService';

describe('Media Link Normalization & URL Guardrails', () => {
  it('rejects javascript: and file: URLs cleanly', () => {
    expect(() => normalizeMediaLink('javascript:alert(1)')).toThrow();
    expect(() => normalizeMediaLink('file:///etc/passwd')).toThrow();
  });

  it('classifies ToffeeShare links honestly as external_transfer rather than MP4 direct_video', () => {
    const res = normalizeMediaLink('https://toffeeshare.com/c/DMU5-1vZSW');
    expect(res.sourceType).toBe('external_transfer');
    expect(res.downloadable).toBe(true);
  });

  it('classifies official YouTube Shorts & Videos with download disabled', () => {
    const shortRes = normalizeMediaLink('https://www.youtube.com/shorts/aircAruvnKk');
    expect(shortRes.sourceType).toBe('youtube_short');
    expect(shortRes.externalId).toBe('aircAruvnKk');
    expect(shortRes.downloadable).toBe(false);
  });

  it('rejects untrusted OTA bundle hosts', () => {
    expect(isTrustedOtaUrl('https://evil.example.com/payload.zip')).toBe(false);
    expect(isTrustedOtaUrl('http://virahitvin8.github.io/bundle.zip')).toBe(false);
    expect(
      isTrustedOtaUrl(
        'https://aorljuausaulfewubqze.supabase.co/storage/v1/object/public/ota-bundles/familyplayer-ota-bundle.zip'
      )
    ).toBe(true);
  });
});
