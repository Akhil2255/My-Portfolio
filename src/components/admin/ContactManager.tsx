import { useEffect, useState, type FormEvent } from 'react';
import { Globe, Loader2, Mail, MapPin, Phone, Plus, Save, Trash2 } from 'lucide-react';
import type { ContactData, SocialLinkItem } from '../../data/portfolioData';
import { isValidEmail, saveContactToDb } from '../../lib/cmsService';
import { isValidHttpUrl } from '../../lib/portfolioService';

interface ContactManagerProps {
  contact: ContactData;
  tableReady: boolean;
  onSaved: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export default function ContactManager({
  contact,
  tableReady,
  onSaved,
  onNotify,
}: ContactManagerProps) {
  const [email, setEmail] = useState(contact.email);
  const [city, setCity] = useState(contact.city);
  const [country, setCountry] = useState(contact.country);
  const [phone, setPhone] = useState(contact.phone);
  const [linkedinUrl, setLinkedinUrl] = useState(contact.linkedinUrl);
  const [githubUrl, setGithubUrl] = useState(contact.githubUrl);
  const [websiteUrl, setWebsiteUrl] = useState(contact.websiteUrl);
  const [otherLinks, setOtherLinks] = useState<SocialLinkItem[]>(contact.otherLinks);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setEmail(contact.email);
    setCity(contact.city);
    setCountry(contact.country);
    setPhone(contact.phone);
    setLinkedinUrl(contact.linkedinUrl);
    setGithubUrl(contact.githubUrl);
    setWebsiteUrl(contact.websiteUrl);
    setOtherLinks(contact.otherLinks);
  }, [contact]);

  const addOtherLink = () => {
    setOtherLinks((prev) => [...prev, { label: '', url: '' }]);
  };

  const updateOtherLink = (index: number, field: 'label' | 'url', value: string) => {
    setOtherLinks((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const removeOtherLink = (index: number) => {
    setOtherLinks((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !isValidEmail(email)) {
      setError('Enter a valid contact email address.');
      return;
    }
    if (linkedinUrl.trim() && !isValidHttpUrl(linkedinUrl)) {
      setError('LinkedIn URL must start with http:// or https://.');
      return;
    }
    if (githubUrl.trim() && !isValidHttpUrl(githubUrl)) {
      setError('GitHub URL must start with http:// or https://.');
      return;
    }
    if (websiteUrl.trim() && !isValidHttpUrl(websiteUrl)) {
      setError('Personal Website URL must start with http:// or https://.');
      return;
    }

    setSaving(true);
    try {
      await saveContactToDb({
        ...contact,
        email: email.trim(),
        city: city.trim(),
        country: country.trim(),
        phone: phone.trim(),
        linkedinUrl: linkedinUrl.trim(),
        githubUrl: githubUrl.trim(),
        websiteUrl: websiteUrl.trim(),
        otherLinks,
      });
      await onSaved();
      onNotify('success', 'Contact details & social links updated across the portfolio.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save contact information.';
      setError(msg);
      onNotify('error', msg);
    } finally {
      setSaving(false);
    }
  };

  const formattedLocation = [city.trim(), country.trim()].filter(Boolean).join(', ');

  return (
    <div className="space-y-6">
      {!tableReady && (
        <div className="border border-[#D7192D]/60 bg-[#D7192D]/10 px-4 py-3 text-xs text-[#F5F5F5]">
          Run <code className="text-[#D7192D]">supabase/migrations/004_portfolio_customization_cms.sql</code>{' '}
          first to save Contact Information to Supabase.
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-5 border border-[#292929] bg-[#0C0C0C] p-6 lg:col-span-8"
          noValidate
        >
          {error && (
            <div role="alert" className="border border-[#D7192D] bg-[#D7192D]/10 px-4 py-3 text-xs text-[#F5F5F5]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cms-email" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                Contact Email *
              </label>
              <input
                id="cms-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cms-phone" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                Phone Number (Optional)
              </label>
              <input
                id="cms-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 ..."
                className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cms-city" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                City / Region
              </label>
              <input
                id="cms-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Kerala"
                className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cms-country" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                Country
              </label>
              <input
                id="cms-country"
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="India"
                className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cms-github" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                GitHub URL
              </label>
              <input
                id="cms-github"
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-xs text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cms-linkedin" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                LinkedIn URL
              </label>
              <input
                id="cms-linkedin"
                type="url"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://linkedin.com/in/..."
                className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-xs text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cms-website" className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
              Personal Website URL (Optional)
            </label>
            <input
              id="cms-website"
              type="url"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://..."
              className="mt-2 w-full border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-xs text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none"
            />
          </div>

          {/* Dynamic Other Links */}
          <div className="border-t border-[#292929] pt-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#999999]">
                Additional Social / Profile Links
              </p>
              <button
                type="button"
                onClick={addOtherLink}
                className="inline-flex items-center gap-1 border border-[#292929] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#F5F5F5] hover:border-[#D7192D]"
              >
                <Plus className="h-3.5 w-3.5 text-[#D7192D]" />
                <span>Add Link</span>
              </button>
            </div>

            {otherLinks.length > 0 && (
              <div className="mt-3 space-y-2.5">
                {otherLinks.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) => updateOtherLink(idx, 'label', e.target.value)}
                      placeholder="Platform (e.g. TryHackMe)"
                      className="border border-[#292929] bg-[#080808] px-3 py-2 text-xs text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none sm:col-span-4"
                    />
                    <input
                      type="url"
                      value={item.url}
                      onChange={(e) => updateOtherLink(idx, 'url', e.target.value)}
                      placeholder="https://..."
                      className="border border-[#292929] bg-[#080808] px-3 py-2 text-xs text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none sm:col-span-7"
                    />
                    <button
                      type="button"
                      onClick={() => removeOtherLink(idx)}
                      aria-label="Remove social link"
                      className="inline-flex items-center justify-center border border-[#292929] py-2 text-[#999999] hover:border-[#D7192D] hover:text-[#D7192D] sm:col-span-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end border-t border-[#292929] pt-5">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 border border-[#D7192D] bg-[#D7192D] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#F5F5F5] transition-colors hover:bg-transparent disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              <span>{saving ? 'Saving...' : 'Save Contact Details'}</span>
            </button>
          </div>
        </form>

        {/* Live Public Formatting Preview */}
        <div className="border border-[#292929] bg-[#0C0C0C] p-6 lg:col-span-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D7192D]">
            Live Formatting Preview
          </p>
          <h2 className="mt-1 font-display text-xl font-bold uppercase text-[#F5F5F5]">
            Public Contact Card
          </h2>

          <div className="mt-5 divide-y divide-[#292929] border-y border-[#292929] text-xs">
            <div className="flex items-center gap-3 py-3.5">
              <Mail className="h-4 w-4 shrink-0 text-[#D7192D]" />
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-[#999999]">Email (mailto:)</p>
                <p className="truncate font-medium text-[#F5F5F5]">{email || '—'}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 py-3.5">
              <MapPin className="h-4 w-4 shrink-0 text-[#D7192D]" />
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#999999]">Location</p>
                <p className="font-medium text-[#F5F5F5]">{formattedLocation || '—'}</p>
              </div>
            </div>

            {phone.trim() && (
              <div className="flex items-center gap-3 py-3.5">
                <Phone className="h-4 w-4 shrink-0 text-[#D7192D]" />
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#999999]">Phone</p>
                  <p className="font-medium text-[#F5F5F5]">{phone}</p>
                </div>
              </div>
            )}

            {websiteUrl.trim() && (
              <div className="flex items-center gap-3 py-3.5">
                <Globe className="h-4 w-4 shrink-0 text-[#D7192D]" />
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-[#999999]">Website</p>
                  <p className="truncate font-medium text-[#F5F5F5]">{websiteUrl}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
