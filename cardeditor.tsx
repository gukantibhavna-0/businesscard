import { useState, ChangeEvent } from 'react';
import { 
  Plus, 
  Trash2, 
  Sparkles, 
  Upload, 
  Palette, 
  Briefcase, 
  Mail, 
  Phone, 
  Globe, 
  MapPin, 
  Layout, 
  Type as FontIcon, 
  User, 
  FileText,
  AlertCircle,
  Loader2,
  Check
} from 'lucide-react';
import { BusinessCard, SocialLink, PRESET_THEMES, AVATAR_PRESETS, TemplateId, FontId } from '../types';

interface CardEditorProps {
  card: BusinessCard;
  onChange: (updatedCard: BusinessCard) => void;
  onSave: () => void;
  isSaving: boolean;
}

export default function CardEditor({ card, onChange, onSave, isSaving }: CardEditorProps) {
  // AI Bio generator sub-states
  const [aiBioInput, setAiBioInput] = useState('');
  const [generatingBio, setGeneratingBio] = useState(false);
  const [aiBioOptions, setAiBioOptions] = useState<{ professional?: string; creative?: string; punchy?: string } | null>(null);
  const [bioError, setBioError] = useState('');

  // AI Text scanner states
  const [rawTextImport, setRawTextImport] = useState('');
  const [scanningText, setScanningText] = useState(false);
  const [scanError, setScanError] = useState('');
  const [scanSuccess, setScanSuccess] = useState(false);

  // Tab state for different editing modes
  const [activeTab, setActiveTab] = useState<'details' | 'design' | 'socials' | 'ai_magic'>('details');

  // Custom theme detail overrides
  const [useCustomColors, setUseCustomColors] = useState(!!card.customTheme);

  // Handle simple details change
  const handleChange = (field: keyof BusinessCard, value: any) => {
    onChange({
      ...card,
      [field]: value
    });
  };

  // Convert uploaded image to base64
  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      handleChange('profileImage', reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Handle preset avatar choice
  const selectPresetAvatar = (url: string) => {
    handleChange('profileImage', url);
  };

  // Add social link
  const addSocialLink = () => {
    const newLink: SocialLink = { platform: 'linkedin', url: '', label: '' };
    handleChange('socials', [...card.socials, newLink]);
  };

  // Remove social link
  const removeSocialLink = (index: number) => {
    const updated = [...card.socials];
    updated.splice(index, 1);
    handleChange('socials', updated);
  };

  // Update social link fields
  const updateSocialLink = (index: number, field: keyof SocialLink, value: string) => {
    const updated = [...card.socials];
    updated[index] = {
      ...updated[index],
      [field]: value
    };
    handleChange('socials', updated);
  };

  // Handle Preset Theme selections
  const handleThemeSelect = (themeId: string) => {
    handleChange('themeId', themeId);
    // Remove custom overrides when picking preset
    const updated = { ...card, themeId, customTheme: undefined };
    setUseCustomColors(false);
    onChange(updated);
  };

  // Handle custom color customization
  const handleCustomColorChange = (colorKey: 'primary' | 'background' | 'cardBg' | 'text', value: string) => {
    const baseTheme = PRESET_THEMES.find(t => t.id === card.themeId) || PRESET_THEMES[0];
    const currentCustom = card.customTheme || {
      id: 'custom_theme',
      name: 'My Custom Palette',
      primary: baseTheme.primary,
      secondary: baseTheme.secondary,
      background: baseTheme.background,
      text: baseTheme.text,
      cardBg: baseTheme.cardBg
    };

    const updatedCustom = {
      ...currentCustom,
      [colorKey]: value
    };

    onChange({
      ...card,
      customTheme: updatedCustom
    });
  };

  // AI API: Generate Bio with Gemini
  const generateAIBio = async () => {
    if (!card.title) {
      setBioError('Please enter a Job Title in the profile details first.');
      return;
    }
    setBioError('');
    setGeneratingBio(true);
    setAiBioOptions(null);

    try {
      const response = await fetch('/api/gemini/generate-bio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: card.name,
          title: card.title,
          company: card.company,
          keywords: aiBioInput
        })
      });

      const data = await response.json();
      if (response.ok) {
        setAiBioOptions(data);
      } else {
        setBioError(data.error || 'Failed to generate AI bios.');
      }
    } catch (err: any) {
      setBioError('Network error connecting to Gemini service.');
    } finally {
      setGeneratingBio(false);
    }
  };

  // AI API: Scan raw text block to autofill card details
  const scanRawText = async () => {
    if (!rawTextImport.trim()) {
      setScanError('Please enter some text description or summary.');
      return;
    }
    setScanError('');
    setScanSuccess(false);
    setScanningText(true);

    try {
      const response = await fetch('/api/gemini/generate-card-from-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: rawTextImport })
      });

      const data = await response.json();
      if (response.ok) {
        // Merge parsed data into active state
        onChange({
          ...card,
          name: data.name || card.name,
          title: data.title || card.title,
          company: data.company || card.company,
          bio: data.bio || card.bio,
          email: data.email || card.email,
          phone: data.phone || card.phone,
          website: data.website || card.website,
          location: data.location || card.location,
          socials: data.socials && data.socials.length > 0 ? data.socials : card.socials
        });
        setScanSuccess(true);
        setRawTextImport('');
        setTimeout(() => setScanSuccess(false), 3000);
      } else {
        setScanError(data.error || 'Failed to analyze text.');
      }
    } catch (err) {
      setScanError('Failed to parse text via Gemini server.');
    } finally {
      setScanningText(false);
    }
  };

  return (
    <div id="card-editor-root" className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full">
      {/* Editor Main Heading */}
      <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between bg-white">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-slate-800" />
          <h1 className="text-sm font-bold text-slate-900 tracking-tight">Personalize Your Card</h1>
        </div>
        <button
          id="btn-save-card"
          onClick={onSave}
          disabled={isSaving}
          className="px-4.5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 shadow-lg shadow-indigo-100 active:scale-95 cursor-pointer"
        >
          {isSaving ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Saving...</span>
            </>
          ) : (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>Publish Card</span>
            </>
          )}
        </button>
      </div>

      {/* Editor Sub-Navigation Tabs - Styled after Clean Minimalism Canvas Tabs */}
      <div className="flex border-b border-slate-100 bg-slate-50/40 text-[11px] tracking-wider">
        <button
          onClick={() => setActiveTab('details')}
          className={`flex-1 py-3 text-center font-bold border-b-2 transition-all uppercase ${
            activeTab === 'details'
              ? 'border-indigo-600 text-indigo-600 bg-white'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          Identity
        </button>
        <button
          onClick={() => setActiveTab('socials')}
          className={`flex-1 py-3 text-center font-bold border-b-2 transition-all uppercase ${
            activeTab === 'socials'
              ? 'border-indigo-600 text-indigo-600 bg-white'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          Socials ({card.socials.length})
        </button>
        <button
          onClick={() => setActiveTab('design')}
          className={`flex-1 py-3 text-center font-bold border-b-2 transition-all uppercase ${
            activeTab === 'design'
              ? 'border-indigo-600 text-indigo-600 bg-white'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          Styling
        </button>
        <button
          onClick={() => setActiveTab('ai_magic')}
          className={`flex-1 py-3 text-center font-bold border-b-2 transition-all flex items-center justify-center gap-1 uppercase ${
            activeTab === 'ai_magic'
              ? 'border-indigo-600 text-indigo-600 bg-indigo-50/15'
              : 'border-transparent text-slate-400 hover:text-slate-600 hover:bg-slate-50/20'
          }`}
        >
          <Sparkles className="w-3 h-3 text-indigo-500 animate-pulse" />
          <span>AI Power</span>
        </button>
      </div>

      {/* Scrollable Workspace Containers */}
      <div className="p-6 overflow-y-auto flex-1 space-y-6 max-h-[580px]">
        
        {/* --- TAB 1: DETAILS / IDENTITY --- */}
        {activeTab === 'details' && (
          <div className="space-y-5 animate-fadeIn">
            {/* Name/Title/Company Grid */}
            <div className="space-y-3">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3 block">Personal Details</label>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">Full Name *</label>
                  <input
                    type="text"
                    value={card.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    placeholder="Jane Doe"
                    className="w-full text-xs md:text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 font-medium transition-all"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">Job Title / Role *</label>
                  <input
                    type="text"
                    value={card.title}
                    onChange={(e) => handleChange('title', e.target.value)}
                    placeholder="Lead Software Architect"
                    className="w-full text-xs md:text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 font-medium transition-all"
                    required
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">Company / Organization</label>
                  <input
                    type="text"
                    value={card.company}
                    onChange={(e) => handleChange('company', e.target.value)}
                    placeholder="Acme Global Inc."
                    className="w-full text-xs md:text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 font-medium transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Profile image settings */}
            <div className="space-y-4 pt-4 border-t border-slate-100">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3 block">Profile Picture</label>
              
              <div className="flex flex-col gap-4">
                {/* Upload row */}
                <div className="flex items-center gap-4">
                  {card.profileImage ? (
                    <img 
                      src={card.profileImage} 
                      alt="Preview Avatar" 
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-full object-cover border border-slate-200 shadow-sm"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 text-xs font-serif italic">JT</div>
                  )}

                  <div className="space-y-1.5 flex-1">
                    <label className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-600 text-[10px] font-bold cursor-pointer transition-colors w-max uppercase tracking-wider">
                      <Upload className="w-3 h-3" />
                      <span>Upload Image</span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleImageUpload} 
                        className="hidden" 
                      />
                    </label>
                    <p className="text-[10px] text-slate-400">JPEG/PNG formats. Optimized automatically on load.</p>
                  </div>
                </div>

                {/* Preset Avatars Selection */}
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Or select preset avatar</p>
                  <div className="flex gap-2">
                    {AVATAR_PRESETS.map((avatarUrl, idx) => (
                      <button
                        key={idx}
                        onClick={() => selectPresetAvatar(avatarUrl)}
                        className={`w-9 h-9 rounded-full overflow-hidden border-2 transition-all hover:scale-105 ${
                          card.profileImage === avatarUrl ? 'border-indigo-600 ring-4 ring-indigo-100 scale-105' : 'border-transparent opacity-80'
                        }`}
                      >
                        <img src={avatarUrl} alt={`Preset ${idx + 1}`} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Direct link URL */}
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">External Image URL</label>
                  <input
                    type="text"
                    value={card.profileImage.startsWith('data:') ? '' : card.profileImage}
                    onChange={(e) => handleChange('profileImage', e.target.value)}
                    placeholder="https://example.com/avatar.jpg"
                    className="w-full text-xs md:text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 font-medium transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Profile Bio */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">Bio / Tagline</label>
                <button
                  type="button"
                  onClick={() => setActiveTab('ai_magic')}
                  className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 flex items-center gap-1 hover:underline"
                >
                  <Sparkles className="w-3 h-3 text-indigo-500" /> Write Bio with AI
                </button>
              </div>
              <textarea
                value={card.bio}
                onChange={(e) => handleChange('bio', e.target.value)}
                placeholder="Brief professional headline summarizing your values, mission, or skills..."
                className="w-full text-xs md:text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 font-medium h-16 resize-none transition-all"
              />
            </div>

            {/* Contact details */}
            <div className="space-y-4 pt-4 border-t border-slate-100">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3 block">Contact Details</label>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1"><Mail className="w-3 h-3 text-slate-400" />Email</label>
                  <input
                    type="email"
                    value={card.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                    placeholder="hello@domain.com"
                    className="w-full text-xs md:text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 font-medium transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1"><Phone className="w-3 h-3 text-slate-400" />Phone</label>
                  <input
                    type="tel"
                    value={card.phone}
                    onChange={(e) => handleChange('phone', e.target.value)}
                    placeholder="+1 (555) 019-2834"
                    className="w-full text-xs md:text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 font-medium transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1"><Globe className="w-3 h-3 text-slate-400" />Website URL</label>
                  <input
                    type="text"
                    value={card.website}
                    onChange={(e) => handleChange('website', e.target.value)}
                    placeholder="https://myportfolio.space"
                    className="w-full text-xs md:text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 font-medium transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1"><MapPin className="w-3 h-3 text-slate-400" />Location</label>
                  <input
                    type="text"
                    value={card.location}
                    onChange={(e) => handleChange('location', e.target.value)}
                    placeholder="San Francisco, CA"
                    className="w-full text-xs md:text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 font-medium transition-all"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- TAB 2: SOCIAL LINKS BUILDER --- */}
        {activeTab === 'socials' && (
          <div className="space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between mb-2">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1 block">Connect Links</label>
                <p className="text-[10px] text-slate-400">Add or manage active digital communication lines.</p>
              </div>
              <button
                type="button"
                onClick={addSocialLink}
                className="flex items-center gap-1 px-3 py-1 rounded-full bg-indigo-50 text-indigo-600 hover:bg-indigo-100 text-[10px] font-bold transition-all cursor-pointer uppercase tracking-wider"
              >
                <Plus className="w-3 h-3" />
                <span>Add Link</span>
              </button>
            </div>

            {card.socials.length === 0 ? (
              <div className="text-center py-10 border border-dashed border-slate-200 rounded-lg bg-slate-50/50">
                <Globe className="w-6 h-6 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">No active links added</p>
                <button
                  type="button"
                  onClick={addSocialLink}
                  className="mt-3 text-[10px] text-indigo-600 font-bold hover:underline uppercase tracking-widest"
                >
                  Create your first link
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {card.socials.map((social, idx) => (
                  <div 
                    key={idx} 
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 relative group flex flex-col md:flex-row gap-3.5 items-start md:items-center"
                  >
                    {/* Platform Selector */}
                    <div className="w-full md:w-1/3">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Platform</label>
                      <select
                        value={social.platform}
                        onChange={(e) => updateSocialLink(idx, 'platform', e.target.value as any)}
                        className="w-full text-xs px-2 py-2 rounded-lg border border-slate-200 outline-none focus:ring-2 focus:ring-indigo-100 font-bold bg-white"
                      >
                        <option value="linkedin">LinkedIn</option>
                        <option value="github">GitHub</option>
                        <option value="twitter">Twitter / X</option>
                        <option value="instagram">Instagram</option>
                        <option value="youtube">YouTube</option>
                        <option value="facebook">Facebook</option>
                        <option value="portfolio">Portfolio/Web</option>
                        <option value="custom">Custom Link</option>
                      </select>
                    </div>

                    {/* URL link */}
                    <div className="w-full md:flex-1">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Profile / Destination URL</label>
                      <input
                        type="url"
                        value={social.url}
                        onChange={(e) => updateSocialLink(idx, 'url', e.target.value)}
                        placeholder="https://linkedin.com/in/username"
                        className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 bg-white outline-none focus:ring-2 focus:ring-indigo-100 font-medium"
                        required
                      />
                    </div>

                    {/* Short display label */}
                    <div className="w-full md:w-1/4">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Label (Optional)</label>
                      <input
                        type="text"
                        value={social.label || ''}
                        onChange={(e) => updateSocialLink(idx, 'label', e.target.value)}
                        placeholder="e.g. My Repo"
                        className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 bg-white outline-none focus:ring-2 focus:ring-indigo-100 font-medium"
                      />
                    </div>

                    {/* Delete button */}
                    <button
                      type="button"
                      onClick={() => removeSocialLink(idx)}
                      className="text-rose-500 hover:text-rose-600 p-2 hover:bg-rose-50 rounded-lg absolute top-2 right-2 md:static transition-colors cursor-pointer self-end md:self-center"
                      title="Remove social link"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* --- TAB 3: DESIGN & CUSTOM THEME PICKER --- */}
        {activeTab === 'design' && (
          <div className="space-y-6 animate-fadeIn">
            {/* 1. Multiple Templates list */}
            <div className="space-y-3">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3 block">1. Select Card Template</label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {[
                  { id: 'minimalist', name: 'Minimalist', desc: 'Clean & modern' },
                  { id: 'professional', name: 'Professional', desc: 'Sleek corporate' },
                  { id: 'creative', name: 'Creative', desc: 'Vibrant & bold' },
                  { id: 'retro_neon', name: 'Retro Neon', desc: 'Cyberpunk glow' },
                  { id: 'tech_mono', name: 'Tech Mono', desc: 'CLI Terminal' },
                  { id: 'glassmorphism', name: 'Glassmorphic', desc: 'Frosted glass' }
                ].map((tpl) => (
                  <button
                    key={tpl.id}
                    onClick={() => handleChange('templateId', tpl.id as TemplateId)}
                    className={`p-3 border-2 text-left rounded-lg transition-all flex flex-col justify-between ${
                      card.templateId === tpl.id 
                        ? 'border-indigo-600 bg-indigo-50/20 shadow-sm' 
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <span className={`text-[11px] font-bold uppercase tracking-wider ${card.templateId === tpl.id ? 'text-indigo-700' : 'text-slate-600'}`}>{tpl.name}</span>
                    <span className="text-[9px] text-slate-400 mt-1">{tpl.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Fonts */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3 block">2. Typography Pairings</label>
              <div className="flex gap-3">
                {[
                  { id: 'sans', name: 'Modern Sans', class: 'font-sans' },
                  { id: 'serif', name: 'Editorial Serif', class: 'font-serif' },
                  { id: 'mono', name: 'Technical Mono', class: 'font-mono' }
                ].map((fnt) => (
                  <button
                    key={fnt.id}
                    onClick={() => handleChange('fontId', fnt.id as FontId)}
                    className={`flex-1 py-2.5 rounded-lg border text-center transition-all ${
                      card.fontId === fnt.id 
                        ? 'border-indigo-600 bg-indigo-50/20 text-indigo-700 font-bold' 
                        : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    <span className={`text-xs ${fnt.class}`}>{fnt.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Color presets */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between mb-3">
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block">3. Color Presets</label>
                <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useCustomColors}
                    onChange={(e) => {
                      setUseCustomColors(e.target.checked);
                      if (!e.target.checked) {
                        // Re-enable preset properties
                        handleChange('customTheme', undefined);
                      } else {
                        // Initialize custom theme colors
                        const currentPreset = PRESET_THEMES.find(t => t.id === card.themeId) || PRESET_THEMES[0];
                        handleChange('customTheme', {
                           id: 'custom_theme',
                           name: 'Custom',
                           primary: currentPreset.primary,
                           secondary: currentPreset.secondary,
                           background: currentPreset.background,
                           text: currentPreset.text,
                           cardBg: currentPreset.cardBg
                        });
                      }
                    }}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Create Custom Theme</span>
                </label>
              </div>

              {!useCustomColors ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {PRESET_THEMES.map((themePreset) => (
                    <button
                      key={themePreset.id}
                      onClick={() => handleThemeSelect(themePreset.id)}
                      className={`p-2 border rounded-lg text-center flex items-center gap-2 transition-all hover:bg-slate-50 ${
                        card.themeId === themePreset.id && !card.customTheme
                          ? 'border-indigo-600 bg-indigo-50/20 font-bold text-indigo-700 shadow-sm'
                          : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
                      }`}
                    >
                      {/* Color circles */}
                      <span className="flex shrink-0">
                        <span className="w-3 h-3 rounded-full inline-block border border-white" style={{ backgroundColor: themePreset.primary }} />
                        <span className="w-3 h-3 rounded-full inline-block border border-white -ml-1" style={{ backgroundColor: themePreset.background }} />
                      </span>
                      <span className="text-[11px] truncate leading-none font-medium">{themePreset.name}</span>
                    </button>
                  ))}
                </div>
              ) : (
                /* Custom theme pickers row */
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 animate-fadeIn">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Customize Card Colors</p>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">Primary Accent</label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={card.customTheme?.primary || '#3b82f6'}
                          onChange={(e) => handleCustomColorChange('primary', e.target.value)}
                          className="w-7 h-7 rounded border border-slate-200 cursor-pointer p-0"
                        />
                        <span className="text-[11px] uppercase font-mono">{card.customTheme?.primary || '#3b82f6'}</span>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">Card Canvas</label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={card.customTheme?.cardBg || '#ffffff'}
                          onChange={(e) => handleCustomColorChange('cardBg', e.target.value)}
                          className="w-7 h-7 rounded border border-slate-200 cursor-pointer p-0"
                        />
                        <span className="text-[11px] uppercase font-mono">{card.customTheme?.cardBg || '#ffffff'}</span>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">Text Color</label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={card.customTheme?.text || '#1e293b'}
                          onChange={(e) => handleCustomColorChange('text', e.target.value)}
                          className="w-7 h-7 rounded border border-slate-200 cursor-pointer p-0"
                        />
                        <span className="text-[11px] uppercase font-mono">{card.customTheme?.text || '#1e293b'}</span>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">Ambient Bg</label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={card.customTheme?.background || '#f1f5f9'}
                          onChange={(e) => handleCustomColorChange('background', e.target.value)}
                          className="w-7 h-7 rounded border border-slate-200 cursor-pointer p-0"
                        />
                        <span className="text-[11px] uppercase font-mono">{card.customTheme?.background || '#f1f5f9'}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* --- TAB 4: AI MAGIC LAB --- */}
        {activeTab === 'ai_magic' && (
          <div className="space-y-6 animate-fadeIn">
            
            {/* 1. AI text scanner */}
            <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-slate-700" />
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-600">AI Profile Scanner</label>
              </div>
              
              <p className="text-xs text-slate-500 leading-relaxed">
                Paste any raw text—such as an email signature, LinkedIn profile snippet, website about section, or a quick summary of yourself—and Gemini AI will parse and instantly fill in your details!
              </p>

              <textarea
                value={rawTextImport}
                onChange={(e) => setRawTextImport(e.target.value)}
                placeholder="Paste signature or bio, e.g.:&#10;Jane Smith&#10;Director of Product at Innovate Labs&#10;jane@innovate.co | (555) 123-4567 | www.innovate.co&#10;San Jose, CA"
                className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white outline-none focus:ring-2 focus:ring-indigo-100 font-medium h-24 transition-all"
              />

              {scanError && (
                <div className="flex items-center gap-2 text-rose-600 text-xs bg-rose-50 p-2.5 rounded-lg border border-rose-100">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span className="font-medium">{scanError}</span>
                </div>
              )}

              {scanSuccess && (
                <div className="flex items-center gap-2 text-emerald-600 text-xs bg-emerald-50 p-2.5 rounded-lg border border-emerald-100">
                  <Check className="w-4 h-4 shrink-0 animate-bounce" />
                  <span className="font-bold">Card updated successfully! Check details.</span>
                </div>
              )}

              <button
                type="button"
                onClick={scanRawText}
                disabled={scanningText}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-bold rounded-lg transition-all shadow shadow-indigo-100 cursor-pointer"
              >
                {scanningText ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Gemini is scanning details...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Scan & Autofill Form</span>
                  </>
                )}
              </button>
            </div>

            {/* 2. AI tagline bio generator */}
            <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600 animate-pulse" />
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-600">AI Tagline & Bio Writer</label>
              </div>
              
              <p className="text-xs text-slate-500 leading-relaxed">
                Need a catchy professional tagline? We will query Gemini utilizing your current Role (<span className="font-bold text-slate-700">{card.title || 'Architect'}</span>) to craft three high-converting bios.
              </p>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Keywords or context (optional)</label>
                <input
                  type="text"
                  value={aiBioInput}
                  onChange={(e) => setAiBioInput(e.target.value)}
                  placeholder="e.g. 10 years experience, love scaling products, minimalist style"
                  className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white outline-none focus:ring-2 focus:ring-indigo-100 font-medium transition-all"
                />
              </div>

              {bioError && (
                <div className="flex items-center gap-2 text-rose-600 text-xs bg-rose-50 p-2.5 rounded-lg border border-rose-100">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span className="font-medium">{bioError}</span>
                </div>
              )}

              <button
                type="button"
                onClick={generateAIBio}
                disabled={generatingBio}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-bold rounded-lg transition-all shadow shadow-indigo-100 cursor-pointer"
              >
                {generatingBio ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Generating bios...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Generate Bios</span>
                  </>
                )}
              </button>

              {/* Suggestions results */}
              {aiBioOptions && (
                <div className="space-y-3 pt-3 animate-slideIn">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Select a bio to insert:</p>
                  
                  <button
                    onClick={() => {
                      handleChange('bio', aiBioOptions.professional);
                      setAiBioOptions(null);
                    }}
                    className="w-full text-left p-3 rounded-lg border border-slate-200 bg-white hover:border-indigo-600 hover:shadow-sm text-xs transition-all flex flex-col gap-1.5"
                  >
                    <span className="font-bold text-[9px] text-slate-400 uppercase tracking-wider">Formal & Professional</span>
                    <span className="text-slate-700 italic">"{aiBioOptions.professional}"</span>
                  </button>

                  <button
                    onClick={() => {
                      handleChange('bio', aiBioOptions.creative);
                      setAiBioOptions(null);
                    }}
                    className="w-full text-left p-3 rounded-lg border border-slate-200 bg-white hover:border-indigo-600 hover:shadow-sm text-xs transition-all flex flex-col gap-1.5"
                  >
                    <span className="font-bold text-[9px] text-indigo-500 uppercase tracking-wider">Creative & Warm</span>
                    <span className="text-slate-700 italic">"{aiBioOptions.creative}"</span>
                  </button>

                  <button
                    onClick={() => {
                      handleChange('bio', aiBioOptions.punchy);
                      setAiBioOptions(null);
                    }}
                    className="w-full text-left p-3 rounded-lg border border-slate-200 bg-white hover:border-indigo-600 hover:shadow-sm text-xs transition-all flex flex-col gap-1.5"
                  >
                    <span className="font-bold text-[9px] text-emerald-500 uppercase tracking-wider">Memorable & Punchy</span>
                    <span className="text-slate-700 italic">"{aiBioOptions.punchy}"</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
