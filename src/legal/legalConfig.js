// Facts the Privacy Policy and Terms depend on. Every TODO here must be filled
// in, and both documents reviewed by a Texas-licensed attorney, before launch.
export const LEGAL = {
  // TODO: the legal name of the person or organization that runs ChapConnect
  // (for example "Jane Doe" or "ChapConnect LLC"). Shown as "run by …".
  operator: '',
  // Privacy, safety, parent and copyright requests all come here.
  contactEmail: 'kl93951@eanesisd.net',
  effectiveDate: 'December 10, 2026',
  venue: 'Travis County, Texas',
  minimumAge: 13,
  // TODO: confirm. When false, the documents say ChapConnect is independent of
  // Eanes ISD, Westlake High School and the Eanes Education Foundation.
  affiliated: false,
};

export const operatorName = () => LEGAL.operator || 'the ChapConnect team';
