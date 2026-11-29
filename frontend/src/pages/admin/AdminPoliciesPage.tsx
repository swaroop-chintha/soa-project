import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { policyService } from '../../services/policyService';
import { Policy, PolicyImage } from '../../types/policy';
import { getErrorMessage } from '../../services/api';
import { StatusBadge } from '../../components/StatusBadge';
import { Modal } from '../../components/Modal';
import {
  Search,
  PlusCircle,
  RefreshCw,
  AlertCircle,
  ExternalLink,
  Shield,
  ArrowRight,
  Check,
  Info,
  Calendar,
  User,
  Hash,
  ImageIcon
} from 'lucide-react';

export const AdminPoliciesPage: React.FC = () => {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');

  // Detail Modal State
  const [selectedPolicyForDetail, setSelectedPolicyForDetail] = useState<Policy | null>(null);

  // Image Refresh Modal State
  const [imageModalPolicy, setImageModalPolicy] = useState<Policy | null>(null);
  const [openverseImages, setOpenverseImages] = useState<PolicyImage[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<PolicyImage | null>(null);
  const [loadingImages, setLoadingImages] = useState(false);
  const [savingImage, setSavingImage] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    fetchPolicies();
  }, []);

  const fetchPolicies = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await policyService.getPolicies();
      setPolicies(data);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    return policies.filter((p) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        p.policyNumber?.toLowerCase().includes(q) ||
        p.customerName?.toLowerCase().includes(q) ||
        p.policyType?.toLowerCase().includes(q) ||
        p.friendlyTitle?.toLowerCase().includes(q);

      const matchesType =
        typeFilter === 'ALL' ||
        p.policyType?.toUpperCase() === typeFilter ||
        (typeFilter === 'AUTO' && p.policyType?.toUpperCase().includes('AUTO')) ||
        (typeFilter === 'HOME' && p.policyType?.toUpperCase().includes('PROPERTY'));

      return matchesSearch && matchesType;
    });
  }, [policies, searchQuery, typeFilter]);

  const formatINR = (val: number | undefined) => {
    if (val === undefined || isNaN(val)) return '₹0.00';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(val);
  };

  // Open the Image Refresh Modal for a given policy
  const handleOpenImageRefresh = async (e: React.MouseEvent, policy: Policy) => {
    e.stopPropagation();
    setImageModalPolicy(policy);
    setSelectedCandidate(null);
    setImageError(null);
    loadImagesForPolicy(policy);
  };

  const loadImagesForPolicy = async (policy: Policy) => {
    setLoadingImages(true);
    setImageError(null);

    try {
      const images = await policyService.searchPolicyImages(policy.policyType, policy.friendlyTitle, 1);
      setOpenverseImages(images);
      if (images.length > 0) {
        setSelectedCandidate(images[0]);
      }
    } catch (err: unknown) {
      setImageError(getErrorMessage(err) || 'Failed to search Openverse images.');
    } finally {
      setLoadingImages(false);
    }
  };

  // Confirm image selection and persist to backend
  const handleSaveSelectedImage = async () => {
    if (!imageModalPolicy || !selectedCandidate) return;

    setSavingImage(true);
    setImageError(null);

    try {
      const updatedImage = await policyService.selectPolicyImage(imageModalPolicy.id, selectedCandidate);

      // Update local state instantly
      setPolicies((prev) =>
        prev.map((p) => (p.id === imageModalPolicy.id ? { ...p, coverImage: updatedImage } : p))
      );

      if (selectedPolicyForDetail && selectedPolicyForDetail.id === imageModalPolicy.id) {
        setSelectedPolicyForDetail((prev) => (prev ? { ...prev, coverImage: updatedImage } : null));
      }

      setNotification({
        type: 'success',
        message: `Cover image for ${imageModalPolicy.policyNumber} successfully updated.`
      });
      setTimeout(() => setNotification(null), 4000);

      setImageModalPolicy(null);
    } catch (err: unknown) {
      setImageError(getErrorMessage(err) || 'Failed to persist image selection.');
    } finally {
      setSavingImage(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`p-3.5 rounded-xl border flex items-center justify-between text-xs font-medium transition-all ${
            notification.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            <Check size={16} className="shrink-0 text-emerald-600" />
            <span>{notification.message}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="text-xs font-semibold underline hover:opacity-80"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-[#EAE6F2]">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#30264A]">Platform Policy Portfolio</h1>
          <p className="text-sm text-[#777181] mt-1">
            Curate insurance policy portfolios with verified Openverse imagery, coverage thresholds, and licensing attribution.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchPolicies}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#D4C7F5] bg-white text-[#5B4886] text-xs font-semibold hover:bg-[#F0EDFF] transition-all cursor-pointer shadow-xs"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
          <Link
            to="/admin/policies/new"
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#5B4886] text-white text-xs font-semibold hover:bg-[#4E3C75] transition-all shadow-xs cursor-pointer"
          >
            <PlusCircle size={14} />
            <span>Issue New Policy</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-sm flex items-center gap-2">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* Filter toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-[#EAE6F2] shadow-xs flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="relative w-full md:w-80">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8E8A98]" />
          <input
            type="text"
            placeholder="Search policy #, title, or customer..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-[#D4C7F5] bg-[#F7F6FA] focus:outline-none focus:border-[#5B4886] transition-all text-[#211D2B]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5 w-full md:w-auto">
          {['ALL', 'HEALTH', 'COMPREHENSIVE', 'PROPERTY', 'TRAVEL', 'LIFE', 'AUTO'].map((tp) => (
            <button
              key={tp}
              onClick={() => setTypeFilter(tp)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                typeFilter === tp
                  ? 'bg-[#5B4886] text-white shadow-xs'
                  : 'bg-[#F7F6FA] text-[#777181] hover:bg-[#F0EDFF] hover:text-[#5B4886]'
              }`}
            >
              {tp}
            </button>
          ))}
        </div>
      </div>

      {/* Responsive Policy Cards Gallery */}
      {loading ? (
        <div className="p-16 flex flex-col items-center justify-center space-y-3 bg-white rounded-2xl border border-[#EAE6F2]">
          <RefreshCw className="w-8 h-8 text-[#5B4886] animate-spin" />
          <p className="text-xs text-[#777181]">Loading insurance policy gallery...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-16 text-center text-xs text-[#777181] bg-white rounded-2xl border border-[#EAE6F2]">
          No policies match your search criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filtered.map((policy) => {
            const cover = policy.coverImage;
            const displayTitle = policy.friendlyTitle || `Aegis ${policy.policyType} Shield`;

            return (
              <div
                key={policy.id}
                onClick={() => setSelectedPolicyForDetail(policy)}
                className="group bg-white rounded-2xl border border-[#EAE6F2] hover:border-[#D4C7F5] shadow-xs hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col cursor-pointer"
              >
                {/* Card Cover Image with aspect ratio 16:10 */}
                <div className="relative aspect-[16/10] bg-[#FAF9FC] overflow-hidden">
                  {cover?.imageUrl ? (
                    <img
                      src={cover.thumbnailUrl || cover.imageUrl}
                      alt={cover.title || displayTitle}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-103"
                      loading="lazy"
                      onError={(e) => {
                        // Fallback placeholder on broken remote URL
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-[#F7F6FA] text-[#777181] gap-1">
                      <ImageIcon size={24} className="text-[#8E8A98]" />
                      <span className="text-[11px]">No cover visual</span>
                    </div>
                  )}

                  {/* Category Pill Overlay */}
                  <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-md bg-[#5B4886]/90 backdrop-blur-xs text-white text-[10px] font-bold tracking-wider uppercase shadow-xs">
                    {policy.policyType}
                  </span>

                  {/* Admin Image Refresh Button */}
                  <button
                    onClick={(e) => handleOpenImageRefresh(e, policy)}
                    title="Change Cover Image via Openverse"
                    className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-white/85 hover:bg-white text-[#5B4886] shadow-sm backdrop-blur-xs transition-transform hover:scale-110 active:scale-95 focus:outline-none cursor-pointer"
                  >
                    <RefreshCw size={13} strokeWidth={2.2} />
                  </button>
                </div>

                {/* Card Content */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h3 className="font-semibold text-sm text-[#30264A] tracking-tight line-clamp-1 group-hover:text-[#5B4886] transition-colors">
                      {displayTitle}
                    </h3>
                    <p className="text-[11px] text-[#777181] mt-0.5">
                      Coverage limit: <strong className="text-[#30264A] font-semibold">{formatINR(Number(policy.coverageAmount))}</strong>
                    </p>
                  </div>

                  {/* Footer Row: Status badge & View details */}
                  <div className="pt-2 border-t border-[#F7F6FA] flex items-center justify-between text-xs">
                    <StatusBadge status={policy.status} size="sm" />
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5B4886] group-hover:translate-x-0.5 transition-transform">
                      <span>View Details</span>
                      <ArrowRight size={12} />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================================= */}
      {/* 1. ADMIN IMAGE REFRESH MODAL (OPENVERSE INTEGRATION)      */}
      {/* ========================================================= */}
      {imageModalPolicy && (
        <Modal
          isOpen={true}
          onClose={() => setImageModalPolicy(null)}
          title={`Curate Image: ${imageModalPolicy.friendlyTitle || imageModalPolicy.policyNumber}`}
          footer={
            <div className="flex items-center justify-between w-full">
              <span className="text-[11px] text-[#777181]">
                Powered by official Openverse discovery
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setImageModalPolicy(null)}
                  disabled={savingImage}
                  className="px-4 py-2 rounded-xl border border-[#D4C7F5] bg-white text-[#777181] text-xs font-semibold hover:bg-[#F7F6FA] transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveSelectedImage}
                  disabled={!selectedCandidate || savingImage}
                  className="px-4 py-2 rounded-xl bg-[#5B4886] hover:bg-[#4E3C75] text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {savingImage ? (
                    <>
                      <RefreshCw size={13} className="animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Check size={14} />
                      <span>Select Image</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          }
        >
          <div className="space-y-4">
            <p className="text-xs text-[#777181]">
              Select an openly licensed cover image mapped to category{' '}
              <strong className="text-[#30264A] uppercase">{imageModalPolicy.policyType}</strong>.
              All license and attribution requirements will be preserved and persisted.
            </p>

            {imageError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle size={14} />
                <span>{imageError}</span>
              </div>
            )}

            {/* Openverse Alternative Results Grid */}
            {loadingImages ? (
              <div className="p-12 flex flex-col items-center justify-center space-y-2">
                <RefreshCw className="w-6 h-6 text-[#5B4886] animate-spin" />
                <p className="text-xs text-[#777181]">Searching Openverse for semantically verified CC landscape images...</p>
              </div>
            ) : openverseImages.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#777181] space-y-3">
                <p>No verified relevant Openverse images found for this category criteria.</p>
                <button
                  type="button"
                  onClick={() => loadImagesForPolicy(imageModalPolicy)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4C7F5] bg-white text-[#5B4886] text-xs font-semibold hover:bg-[#F0EDFF] transition cursor-pointer"
                >
                  <RefreshCw size={12} />
                  <span>Retry Discovery</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-h-72 overflow-y-auto p-1">
                {openverseImages.map((img, idx) => {
                  const isSelected = selectedCandidate?.imageUrl === img.imageUrl;
                  return (
                    <div
                      key={img.openverseId || idx}
                      onClick={() => setSelectedCandidate(img)}
                      className={`relative aspect-[16/10] rounded-xl overflow-hidden border-2 cursor-pointer transition-all ${
                        isSelected
                          ? 'border-[#5B4886] ring-2 ring-[#5B4886]/30 shadow-sm scale-101'
                          : 'border-[#EAE6F2] hover:border-[#D4C7F5]'
                      }`}
                    >
                      <img
                        src={img.thumbnailUrl || img.imageUrl}
                        alt={img.title || 'Candidate visual'}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                      {isSelected && (
                        <div className="absolute top-1.5 right-1.5 bg-[#5B4886] text-white p-1 rounded-full shadow-xs">
                          <Check size={11} strokeWidth={3} />
                        </div>
                      )}
                      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent p-1.5 text-[9px] text-white truncate">
                        {img.title || 'Visual'}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Preview & License Metadata Breakdown */}
            {selectedCandidate && (
              <div className="p-3.5 bg-[#FAF9FC] rounded-xl border border-[#EAE6F2] space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#30264A] truncate max-w-[280px]">
                    {selectedCandidate.title || 'Selected Cover Visual'}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#F0EDFF] text-[#5B4886] border border-[#D4C7F5]">
                    {selectedCandidate.license} {selectedCandidate.licenseVersion || ''}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] text-[#777181]">
                  <div>
                    Creator:{' '}
                    {selectedCandidate.creatorUrl ? (
                      <a
                        href={selectedCandidate.creatorUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#5B4886] font-medium hover:underline inline-flex items-center gap-0.5"
                      >
                        {selectedCandidate.creator}
                        <ExternalLink size={9} />
                      </a>
                    ) : (
                      <span className="text-[#30264A]">{selectedCandidate.creator || 'Openverse'}</span>
                    )}
                  </div>
                  <div>
                    Provider: <span className="text-[#30264A] font-medium">{selectedCandidate.provider || 'openverse'}</span>
                  </div>
                </div>

                {selectedCandidate.attribution && (
                  <p className="text-[10px] text-[#8E8A98] italic pt-1 border-t border-[#EAE6F2]">
                    {selectedCandidate.attribution}
                  </p>
                )}
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* ========================================================= */}
      {/* 2. POLICY DETAIL DRILL-DOWN MODAL                         */}
      {/* ========================================================= */}
      {selectedPolicyForDetail && (
        <Modal
          isOpen={true}
          onClose={() => setSelectedPolicyForDetail(null)}
          title={`Policy Details — ${selectedPolicyForDetail.friendlyTitle || selectedPolicyForDetail.policyNumber}`}
          footer={
            <div className="flex items-center justify-between w-full">
              <button
                type="button"
                onClick={(e) => {
                  const pol = selectedPolicyForDetail;
                  setSelectedPolicyForDetail(null);
                  handleOpenImageRefresh(e, pol);
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D4C7F5] bg-white text-[#5B4886] text-xs font-semibold hover:bg-[#F0EDFF] transition-all cursor-pointer shadow-xs"
              >
                <RefreshCw size={13} />
                <span>Replace Cover Image</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedPolicyForDetail(null)}
                className="px-4 py-2 rounded-xl bg-[#5B4886] text-white text-xs font-semibold hover:bg-[#4E3C75] transition-all cursor-pointer shadow-xs"
              >
                Close
              </button>
            </div>
          }
        >
          <div className="space-y-5">
            {/* Cover Image & Quick Overview */}
            <div className="relative aspect-[16/9] rounded-2xl overflow-hidden border border-[#EAE6F2] bg-[#FAF9FC]">
              {selectedPolicyForDetail.coverImage?.imageUrl ? (
                <img
                  src={selectedPolicyForDetail.coverImage.imageUrl}
                  alt={selectedPolicyForDetail.coverImage.title || 'Policy Cover'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-[#777181]">
                  No cover visual
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-4 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-[#5B4886] text-white">
                      {selectedPolicyForDetail.policyType}
                    </span>
                    <h2 className="text-lg font-bold mt-1">
                      {selectedPolicyForDetail.friendlyTitle || selectedPolicyForDetail.policyNumber}
                    </h2>
                  </div>
                  <StatusBadge status={selectedPolicyForDetail.status} size="sm" />
                </div>
              </div>
            </div>

            {/* Policy Information Section */}
            <div className="bg-[#FAF9FC] p-4 rounded-xl border border-[#EAE6F2] space-y-3">
              <h4 className="text-xs font-bold text-[#30264A] uppercase tracking-wider flex items-center gap-1.5">
                <Info size={14} className="text-[#5B4886]" />
                <span>Policy Information</span>
              </h4>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[#777181] text-[11px] flex items-center gap-1">
                    <Hash size={12} /> Policy ID
                  </span>
                  <span className="font-semibold text-[#30264A]">#{selectedPolicyForDetail.id}</span>
                </div>
                <div>
                  <span className="text-[#777181] text-[11px] flex items-center gap-1">
                    <Shield size={12} /> Policy Number
                  </span>
                  <span className="font-semibold text-[#30264A]">{selectedPolicyForDetail.policyNumber}</span>
                </div>
                <div>
                  <span className="text-[#777181] text-[11px] flex items-center gap-1">
                    <User size={12} /> Policyholder / Customer
                  </span>
                  <span className="font-semibold text-[#30264A]">{selectedPolicyForDetail.customerName}</span>
                </div>
                <div>
                  <span className="text-[#777181] text-[11px] flex items-center gap-1">
                    <Calendar size={12} /> Validity Window
                  </span>
                  <span className="font-semibold text-[#30264A]">
                    {selectedPolicyForDetail.startDate} to {selectedPolicyForDetail.endDate}
                  </span>
                </div>
              </div>
            </div>

            {/* Coverage Details Section */}
            <div className="bg-[#FAF9FC] p-4 rounded-xl border border-[#EAE6F2] space-y-2">
              <h4 className="text-xs font-bold text-[#30264A] uppercase tracking-wider flex items-center gap-1.5">
                <Shield size={14} className="text-[#5B4886]" />
                <span>Coverage & Underwriting Terms</span>
              </h4>
              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-[#777181]">Maximum Guaranteed Limit:</span>
                <span className="text-sm font-bold text-[#5B4886]">
                  {formatINR(Number(selectedPolicyForDetail.coverageAmount))}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#777181]">Statutory Deductible:</span>
                <span className="font-medium text-[#30264A]">Standard per policy guidelines</span>
              </div>
            </div>

            {/* Image Licensing & Openverse Attribution Section */}
            {selectedPolicyForDetail.coverImage && (
              <div className="bg-[#FAF9FC] p-4 rounded-xl border border-[#EAE6F2] space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-[#30264A] uppercase tracking-wider flex items-center gap-1.5">
                    <ImageIcon size={14} className="text-[#5B4886]" />
                    <span>Image Licensing & Attribution</span>
                  </h4>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#F0EDFF] text-[#5B4886] border border-[#D4C7F5]">
                    {selectedPolicyForDetail.coverImage.license || 'CC'}{' '}
                    {selectedPolicyForDetail.coverImage.licenseVersion || ''}
                  </span>
                </div>

                <div className="text-[11px] text-[#777181] space-y-1">
                  <div>
                    Creator:{' '}
                    {selectedPolicyForDetail.coverImage.creatorUrl ? (
                      <a
                        href={selectedPolicyForDetail.coverImage.creatorUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#5B4886] font-medium hover:underline inline-flex items-center gap-0.5"
                      >
                        {selectedPolicyForDetail.coverImage.creator || 'Openverse Contributor'}
                        <ExternalLink size={9} />
                      </a>
                    ) : (
                      <span className="text-[#30264A]">
                        {selectedPolicyForDetail.coverImage.creator || 'Openverse Contributor'}
                      </span>
                    )}
                  </div>

                  {selectedPolicyForDetail.coverImage.sourceUrl && (
                    <div>
                      Source:{' '}
                      <a
                        href={selectedPolicyForDetail.coverImage.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#5B4886] font-medium hover:underline inline-flex items-center gap-0.5"
                      >
                        Original Provider Page
                        <ExternalLink size={9} />
                      </a>
                    </div>
                  )}

                  {selectedPolicyForDetail.coverImage.licenseUrl && (
                    <div>
                      License deed:{' '}
                      <a
                        href={selectedPolicyForDetail.coverImage.licenseUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#5B4886] font-medium hover:underline inline-flex items-center gap-0.5"
                      >
                        Creative Commons Deed
                        <ExternalLink size={9} />
                      </a>
                    </div>
                  )}

                  {selectedPolicyForDetail.coverImage.attribution && (
                    <p className="text-[10px] text-[#8E8A98] italic pt-1.5 border-t border-[#EAE6F2]">
                      {selectedPolicyForDetail.coverImage.attribution}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};

export default AdminPoliciesPage;
