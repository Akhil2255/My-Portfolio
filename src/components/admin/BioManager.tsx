import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Loader2, Plus, Save, X } from 'lucide-react';
import type { ProfileData } from '../../data/portfolioData';
import { saveProfileToDb } from '../../lib/cmsService';

interface BioManagerProps {
  profile: ProfileData;
  tableReady: boolean;
  onSaved: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export default function BioManager({
  profile,
  tableReady,
  onSaved,
  onNotify,
}: BioManagerProps) {
  const [brandName, setBrandName] = useState(profile.brandName);
  const [greeting, setGreeting] = useState(profile.greeting);
  const [fullName, setFullName] = useState(profile.fullName);
  const [professionalTitle, setProfessionalTitle] = useState(profile.professionalTitle);
  const [tagline, setTagline] = useState(profile.tagline);
  const [shortIntro, setShortIntro] = useState(profile.shortIntro);
  const [heroDescription, setHeroDescription] = useState(profile.heroDescription);
  const [aboutHeading, setAboutHeading] = useState(profile.aboutHeading);
  const [fullBiography, setFullBiography] = useState(profile.fullBiography);
  const [yearsOfExperience, setYearsOfExperience] = useState(profile.yearsOfExperience);
  const [availability, setAvailability] = useState(profile.availability);
  const [areasOfInterest, setAreasOfInterest] = useState<string[]>(profile.areasOfInterest);
  const [personalHighlights, setPersonalHighlights] = useState<string[]>(
    profile.personalHighlights
  );

  const [interestInput, setInterestInput] = useState('');
  const [highlightInput, setHighlightInput] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setBrandName(profile.brandName);
    setGreeting(profile.greeting);
    setFullName(profile.fullName);
    setProfessionalTitle(profile.professionalTitle);
    setTagline(profile.tagline);
    setShortIntro(profile.shortIntro);
    setHeroDescription(profile.heroDescription);
    setAboutHeading(profile.aboutHeading);
    setFullBiography(profile.fullBiography);
    setYearsOfExperience(profile.yearsOfExperience);
    setAvailability(profile.availability);
    setAreasOfInterest(profile.areasOfInterest);
    setPersonalHighlights(profile.personalHighlights);
  }, [profile]);

  const addInterest = () => {
    const clean = interestInput.trim();
    if (!clean) return;
    if (!areasOfInterest.some((item) => item.toLowerCase() === clean.toLowerCase())) {
      setAreasOfInterest((prev) => [...prev, clean]);
    }
    setInterestInput('');
  };

  const addHighlight = () => {
    const clean = highlightInput.trim();
    if (!clean) return;
    if (!personalHighlights.some((item) => item.toLowerCase() === clean.toLowerCase())) {
      setPersonalHighlights((prev) => [...prev, clean]);
    }
    setHighlightInput('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError('Full name is required.');
      return;
    }
    if (!professionalTitle.trim()) {
      setError('Professional title / headline is required.');
      return;
    }

    setSaving(true);
    try {
      await saveProfileToDb({
        ...profile,
        brandName: brandName.trim() || fullName.trim(),
        greeting: greeting.trim() || "Hello, I'm",
        fullName: fullName.trim(),
        professionalTitle: professionalTitle.trim(),
        tagline: tagline.trim(),
        shortIntro: shortIntro.trim(),
        heroDescription: heroDescription.trim(),
        aboutHeading: aboutHeading.trim() || 'About Me',
        fullBiography: fullBiography.trim(),
        yearsOfExperience: yearsOfExperience.trim(),
        availability: availability.trim(),
        areasOfInterest,
        personalHighlights,
      });
      await onSaved();
      onNotify('success', 'Bio, Hero introduction, and About Me content saved live.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save bio settings.';
      setError(msg);
      onNotify('error', msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {!tableReady && (
        <div className="border border-[#D7192D]/60 bg-[#D7192D]/10 px-4 py-3 text-xs text-[#F5F5F5]">
          Run <code className="text-[#D7192D]">supabase/migrations/004_portfolio_customization_cms.sql</code>{' '}
          in Supabase SQL Editor first to save Bio / About changes.
        </div>
      )}

      {/* Preview Toggle Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-[#292929] bg-[#0C0C0C] px-5 py-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#F5F5F5]">
            Identity, Hero Headline &amp; About Narrative
          </p>
          <p className="mt-0.5 text-xs text-[#999999]">
            Updates Navbar brand, Hero intro, About biography, Highlights, and CLI <code className="text-[#F5F5F5]">whoami</code>.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowPreview((prev) => !prev)}
          className={`inline-flex items-center gap-2 border px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-colors ${
            showPreview
              ? 'border-[#D7192D] bg-[#D7192D]/15 text-[#F5F5F5]'
              : 'border-[#292929] text-[#999999] hover:border-[#D7192D] hover:text-[#F5F5F5]'
          }`}
        >
          {showPreview ? <EyeOff className="h-3.5 w-3.5 text-[#D7192D]" /> : <Eye className="h-3.5 w-3.5 text-[#D7192D]" />}
          <span>{showPreview ? 'Hide Live Preview' : 'Preview Changes'}</span>
        </button>
      </div>

      {/* Live Preview Panel */}
      {showPreview && (
        <div className="border border-[#D7192D]/70 bg-[#080808] p-6 space-y-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D7192D]">
            Public Portfolio Preview (Unsaved Draft)
          </p>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="border-r border-[#292929] pr-0 lg:pr-6">
              <p className="font-script text-2xl text-[#F5F5F5]">{greeting || "Hello, I'm"}</p>
              <h3 className="mt-1 font-display text-4xl font-bold uppercase text-[#F5F5F5]">
                {fullName || 'Your Name'}
              </h3>
              <p className="mt-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#D7192D]">
                {professionalTitle}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-[#999999]">{shortIntro}</p>
              {heroDescription && (
                <p className="mt-2 text-xs text-[#F5F5F5]/80">{heroDescription}</p>
              )}
              {tagline && (
                <p className="mt-3 border-l-2 border-[#D7192D] pl-3 text-xs italic text-[#F5F5F5]/85">
                  {tagline}
                </p>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-xl font-bold uppercase text-[#F5F5F5]">
                  {aboutHeading || 'About Me'}
                </h4>
                {yearsOfExperience && (
                  <span className="border border-[#292929] bg-[#0C0C0C] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#D7192D]">
                    {yearsOfExperience}
                  </span>
                )}
              </div>
              <p className="whitespace-pre-line text-xs leading-relaxed text-[#999999]">
                {fullBiography}
              </p>
              {areasOfInterest.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {areasOfInterest.map((area) => (
                    <span
                      key={area}
                      className="border border-[#292929] bg-[#0C0C0C] px-2.5 py-1 text-[10px] uppercase tracking-wider text-[#F5F5F5]"
                    >
                      {area}
                    </span>
                  ))}
                </div>
              )}
              {personalHighlights.length > 0 && (
                <ul className="space-y-1 pt-1 text-xs text-[#999999]">
                  {personalHighlights.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="text-[#D7192D]">/</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6 border border-[#292929] bg-[#0C0C0C] p-6" noValidate>
        {error && (
          <div
            role="alert"
            className="border border-[#D7192D] bg-[#D7192D]/10 px-4 py-3 text-xs text-[#F5F5F5]"
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="bio-brand" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
              Navbar Brand Name
            </label>
            <input
              id="bio-brand"
              type="text"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="bio-greeting" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
              Hero Greeting
            </label>
            <input
              id="bio-greeting"
              type="text"
              value={greeting}
              onChange={(e) => setGreeting(e.target.value)}
              className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="bio-fullname" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
              Full Name *
            </label>
            <input
              id="bio-fullname"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="bio-title" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
              Professional Title / Role *
            </label>
            <input
              id="bio-title"
              type="text"
              required
              value={professionalTitle}
              onChange={(e) => setProfessionalTitle(e.target.value)}
              className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="bio-tagline" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
              Tagline / Quote Line
            </label>
            <input
              id="bio-tagline"
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="bio-intro" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
              Short Hero Intro
            </label>
            <textarea
              id="bio-intro"
              rows={3}
              value={shortIntro}
              onChange={(e) => setShortIntro(e.target.value)}
              className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm leading-relaxed text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="bio-hero-desc" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
              Hero Secondary Description
            </label>
            <textarea
              id="bio-hero-desc"
              rows={3}
              value={heroDescription}
              onChange={(e) => setHeroDescription(e.target.value)}
              className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm leading-relaxed text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="bio-about-heading" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
              About Section Heading
            </label>
            <input
              id="bio-about-heading"
              type="text"
              value={aboutHeading}
              onChange={(e) => setAboutHeading(e.target.value)}
              className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="bio-yoe" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
              Years of Experience (Optional)
            </label>
            <input
              id="bio-yoe"
              type="text"
              value={yearsOfExperience}
              onChange={(e) => setYearsOfExperience(e.target.value)}
              placeholder="e.g. 2+ Years Labs & Projects"
              className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="bio-availability" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
              Availability Status
            </label>
            <input
              id="bio-availability"
              type="text"
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="bio-full" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
            Full Biography / About Description (Supports Multiple Paragraphs)
          </label>
          <textarea
            id="bio-full"
            rows={5}
            value={fullBiography}
            onChange={(e) => setFullBiography(e.target.value)}
            className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm leading-relaxed text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
          />
        </div>

        {/* Areas of Interest */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div>
            <label htmlFor="bio-interest-input" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
              Areas of Interest / Focus
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id="bio-interest-input"
                type="text"
                value={interestInput}
                onChange={(e) => setInterestInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addInterest();
                  }
                }}
                placeholder="e.g. Cloud Security"
                className="flex-1 border border-[#292929] bg-[#080808] px-3.5 py-2 text-xs text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
              />
              <button
                type="button"
                onClick={addInterest}
                className="inline-flex items-center gap-1 border border-[#292929] bg-[#080808] px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-[#F5F5F5] hover:border-[#D7192D]"
              >
                <Plus className="h-3.5 w-3.5 text-[#D7192D]" />
                <span>Add</span>
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {areasOfInterest.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1.5 border border-[#292929] bg-[#080808] px-2.5 py-1 text-xs text-[#F5F5F5]"
                >
                  <span>{item}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${item}`}
                    onClick={() =>
                      setAreasOfInterest((prev) => prev.filter((x) => x !== item))
                    }
                    className="text-[#999999] hover:text-[#D7192D]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Personal Highlights */}
          <div>
            <label htmlFor="bio-highlight-input" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
              Personal Highlights
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id="bio-highlight-input"
                type="text"
                value={highlightInput}
                onChange={(e) => setHighlightInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addHighlight();
                  }
                }}
                placeholder="e.g. Built end-to-end clinical ML diagnostic pipeline"
                className="flex-1 border border-[#292929] bg-[#080808] px-3.5 py-2 text-xs text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
              />
              <button
                type="button"
                onClick={addHighlight}
                className="inline-flex items-center gap-1 border border-[#292929] bg-[#080808] px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-[#F5F5F5] hover:border-[#D7192D]"
              >
                <Plus className="h-3.5 w-3.5 text-[#D7192D]" />
                <span>Add</span>
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {personalHighlights.map((item) => (
                <div
                  key={item}
                  className="flex items-center justify-between gap-2 border border-[#292929] bg-[#080808] px-3 py-2 text-xs text-[#F5F5F5]"
                >
                  <span>{item}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${item}`}
                    onClick={() =>
                      setPersonalHighlights((prev) => prev.filter((x) => x !== item))
                    }
                    className="text-[#999999] hover:text-[#D7192D]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-[#292929] pt-5">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 border border-[#D7192D] bg-[#D7192D] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#F5F5F5] transition-colors hover:bg-transparent disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>{saving ? 'Saving...' : 'Save Bio & About'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
