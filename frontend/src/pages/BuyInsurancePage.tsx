import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../components/PageHeader';
import { Modal } from '../components/Modal';
import { Button } from '../components/Button';
import { policyService } from '../services/policyService';
import { PolicyImage } from '../types/policy';
import {
  HeartPulse,
  Shield,
  Car,
  Home,
  Plane,
  CheckCircle2,
  XCircle,
  PlusCircle,
  Info,
  Sparkles,
  ExternalLink,
  ImageIcon
} from 'lucide-react';

interface InsuranceProduct {
  id: string;
  name: string;
  category: 'Health' | 'Life' | 'Motor' | 'Home' | 'Travel';
  tagline: string;
  coverageCeiling: string;
  premiumEstimate: string;
  billingFrequency: string;
  benefits: string[];
  exclusions: string[];
  addOns: string[];
  description: string;
}

const STATIC_CATEGORY_IMAGES: Record<string, PolicyImage> = {
  HEALTH: {
    imageUrl: 'https://live.staticflickr.com/3063/2943206552_3dac415200_b.jpg',
    thumbnailUrl: 'https://api.openverse.org/v1/images/b4016f2b-3318-4e21-a5a4-a02a4ea7d7e4/thumb/',
    title: 'Healthcare Clinic Doctor Consultation',
    creator: 'oneVillage Initiative',
    creatorUrl: 'https://www.flickr.com/photos/onevillage',
    license: 'BY-SA',
    licenseVersion: '2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0/',
    provider: 'flickr',
    attribution: '"Healthcare Clinic Doctor Consultation" by oneVillage Initiative is licensed under CC BY-SA 2.0.'
  },
  LIFE: {
    imageUrl: 'https://live.staticflickr.com/736/21030046892_eceace3dea_b.jpg',
    thumbnailUrl: 'https://api.openverse.org/v1/images/9ab08f95-d5a9-4b14-befc-9fd60b849a01/thumb/',
    title: 'Family Parents and Children Portrait',
    creator: 'BC Gov Photos',
    creatorUrl: 'https://www.flickr.com/photos/bcgovphotos',
    license: 'BY-NC-ND',
    licenseVersion: '2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-nc-nd/2.0/',
    provider: 'flickr',
    attribution: '"Family Parents and Children Portrait" by BC Gov Photos is licensed under CC BY-NC-ND 2.0.'
  },
  MOTOR: {
    imageUrl: 'https://live.staticflickr.com/3030/2659113442_cfa4cb84b0.jpg',
    thumbnailUrl: 'https://api.openverse.org/v1/images/a6f1098d-d189-4f80-b8af-f8388118f109/thumb/',
    title: 'Automobile Highway Roadway Transit',
    creator: 'World Bank Photo Collection',
    creatorUrl: 'https://www.flickr.com/photos/worldbank',
    license: 'BY-NC-ND',
    licenseVersion: '2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-nc-nd/2.0/',
    provider: 'flickr',
    attribution: '"Automobile Highway Roadway Transit" by World Bank Photo Collection is licensed under CC BY-NC-ND 2.0.'
  },
  HOME: {
    imageUrl: 'https://live.staticflickr.com/8510/8500232641_d2d9b1fabc_b.jpg',
    thumbnailUrl: 'https://api.openverse.org/v1/images/07b62568-9e04-4aa8-b8ab-921be5b50644/thumb/',
    title: 'Modern Residential Property',
    creator: 'Kevin_Morris',
    creatorUrl: 'https://www.flickr.com/photos/kevin_morris',
    license: 'BY-NC',
    licenseVersion: '2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-nc/2.0/',
    provider: 'flickr',
    attribution: '"Modern Residential Property" by Kevin_Morris is licensed under CC BY-NC 2.0.'
  },
  TRAVEL: {
    imageUrl: 'https://live.staticflickr.com/3663/3516541568_dae086df7c_b.jpg',
    thumbnailUrl: 'https://api.openverse.org/v1/images/582e8576-0e29-40d7-be85-df079e9cfeea/thumb/',
    title: 'Global Voyager Commercial Aircraft Flight',
    creator: 'fdecomite',
    creatorUrl: 'https://www.flickr.com/photos/fdecomite',
    license: 'BY',
    licenseVersion: '2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
    provider: 'flickr',
    attribution: '"Global Voyager Commercial Aircraft Flight" by fdecomite is licensed under CC BY 2.0.'
  }
};

const PRODUCTS: InsuranceProduct[] = [
  // Health
  {
    id: 'health-optima',
    name: 'Aegis Comprehensive Health Guard',
    category: 'Health',
    tagline: 'Complete in-patient hospitalization and outpatient diagnostics protection.',
    coverageCeiling: '₹50,00,000',
    premiumEstimate: '₹1,450',
    billingFrequency: 'month',
    benefits: [
      'Zero co-pay at in-network partner hospitals',
      'Daycare medical procedures covered with 2-hour pre-authorization',
      'Annual preventive health checkup voucher',
      'Pre and post hospitalization coverage (60/180 days)'
    ],
    exclusions: [
      'Pre-existing conditions during initial 24-month moratorium',
      'Cosmetic and aesthetic surgical enhancements',
      'Non-prescribed alternative homeopathic remedies'
    ],
    addOns: ['Maternity & Newborn Care Rider', 'Critical Illness Lump Sum Booster', 'International Medical Evacuation'],
    description: 'Our benchmark health coverage product designed to shield your family from catastrophic medical inflation, backed by automated claims settlement via the Aegis Approval engine.'
  },
  {
    id: 'health-silver',
    name: 'Aegis Essential Care Plan',
    category: 'Health',
    tagline: 'Accessible catastrophic illness and critical injury coverage.',
    coverageCeiling: '₹15,00,000',
    premiumEstimate: '₹680',
    billingFrequency: 'month',
    benefits: [
      'Hospital room rent allowance up to ₹5,000/day',
      'ICU charges covered up to sum insured',
      'Emergency ambulance transportation expenses'
    ],
    exclusions: [
      'Outpatient routine dental consultations',
      'Spectacles and refractive laser surgery'
    ],
    addOns: ['Daily Hospital Cash Allowance', 'Personal Accident Extension'],
    description: 'A focused, value-oriented health policy offering fundamental hospitalization safeguards with fast adjudication.'
  },

  // Life
  {
    id: 'life-term-protect',
    name: 'Aegis Pure Term Protection',
    category: 'Life',
    tagline: 'Guaranteed financial security for your dependents with flexible terms.',
    coverageCeiling: '₹1,00,00,000',
    premiumEstimate: '₹1,250',
    billingFrequency: 'month',
    benefits: [
      'Lump-sum tax-free payout on terminal illness or demise',
      'Level premiums locked in for entire 30-year policy period',
      'Accelerated payout on accidental disability'
    ],
    exclusions: [
      'Self-inflicted harm or suicide within first policy year',
      'Participation in hazardous extreme competitive sports without rider'
    ],
    addOns: ['Waiver of Premium on Total Disability', 'Accidental Demise Double Indemnity'],
    description: 'Pure life protection engineered to ensure your family maintains their standard of living, mortgage payments, and educational commitments.'
  },

  // Motor
  {
    id: 'motor-comprehensive',
    name: 'Aegis Premier Motor Shield',
    category: 'Motor',
    tagline: 'Total bumper-to-bumper vehicle coverage and 24/7 roadside assistance.',
    coverageCeiling: '₹12,50,000',
    premiumEstimate: '₹850',
    billingFrequency: 'month',
    benefits: [
      'Zero depreciation cover on all body and mechanical parts',
      'Engine protection rider against water ingress and hydrostatic lock',
      'Cashless repair network across 1,200+ certified service centers'
    ],
    exclusions: [
      'Driving under influence of alcohol or intoxicating substances',
      'Consequential mechanical breakdown without external impact'
    ],
    addOns: ['Return to Invoice (100% replacement value)', 'Key & Lock Replacement', 'Consumables Cover'],
    description: 'Comprehensive auto insurance keeping you moving forward with digital claims processing and immediate tow dispatch.'
  },

  // Home
  {
    id: 'home-haven',
    name: 'Aegis Residential Haven Protect',
    category: 'Home',
    tagline: 'Comprehensive structure and content security against fire, flood, and theft.',
    coverageCeiling: '₹75,00,000',
    premiumEstimate: '₹420',
    billingFrequency: 'month',
    benefits: [
      'Reconstruction cost coverage for dwelling and boundary walls',
      'Burglary and theft indemnity for electronics, art, and furniture',
      'Temporary alternate living accommodation expenses'
    ],
    exclusions: [
      'Wilful neglect or defective construction prior to policy inception',
      'Losses caused by war or civil unrest'
    ],
    addOns: ['Tenant Liability Protection', 'Home Appliance Breakdown Cover', 'Valuable Jewellery Floater'],
    description: 'Complete home and household protection against natural disasters, accidental fires, and residential property losses.'
  },

  // Travel
  {
    id: 'travel-global',
    name: 'Aegis Global Explorer Voyager',
    category: 'Travel',
    tagline: 'Worldwide international medical emergency and trip disruption protection.',
    coverageCeiling: '₹25,00,000',
    premiumEstimate: '₹950',
    billingFrequency: 'trip',
    benefits: [
      'Overseas emergency sickness and hospitalization indemnity',
      'Baggage loss, flight cancellation, and missed connection compensation',
      'Emergency passport loss replacement assistance'
    ],
    exclusions: [
      'Travel undertaken against official advisory of destination embassies',
      'Pre-planned medical tourism treatments'
    ],
    addOns: ['Adventure Sports Winter Rider', 'Home Burglary While Abroad'],
    description: 'Seamless travel insurance with global cashless assistance and digital claim lodging from anywhere in the world.'
  }
];

export const BuyInsurancePage: React.FC = () => {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [detailProduct, setDetailProduct] = useState<InsuranceProduct | null>(null);
  const [catalogueImages, setCatalogueImages] = useState<Record<string, PolicyImage>>({});

  const categories = ['ALL', 'Health', 'Life', 'Motor', 'Home', 'Travel'];

  useEffect(() => {
    const fetchImages = async () => {
      try {
        const images = await policyService.getCatalogueImages();
        setCatalogueImages(images);
      } catch (err) {
        console.warn('Could not retrieve dynamic catalogue images, using verified defaults:', err);
      }
    };
    fetchImages();
  }, []);

  const getProductImage = (product: InsuranceProduct): PolicyImage => {
    const catUpper = product.category.toUpperCase();
    if (catalogueImages[catUpper] && catalogueImages[catUpper].imageUrl) {
      return catalogueImages[catUpper];
    }
    return STATIC_CATEGORY_IMAGES[catUpper] || STATIC_CATEGORY_IMAGES.HEALTH;
  };

  const filteredProducts = PRODUCTS.filter((p) => {
    return selectedCategory === 'ALL' || p.category === selectedCategory;
  });

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'Health':
        return <HeartPulse className="w-4 h-4 text-rose-500" />;
      case 'Life':
        return <Shield className="w-4 h-4 text-indigo-500" />;
      case 'Motor':
        return <Car className="w-4 h-4 text-amber-500" />;
      case 'Home':
        return <Home className="w-4 h-4 text-emerald-500" />;
      case 'Travel':
        return <Plane className="w-4 h-4 text-sky-500" />;
      default:
        return <Sparkles className="w-4 h-4 text-[#5B4886]" />;
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Insurance Product Catalogue"
        subtitle="Explore coverage solutions across Health, Life, Motor, Home, and Travel with transparent policy limits."
        breadcrumbs={[{ label: 'Buy Insurance' }]}
      />

      {/* Backend Integration Notice Banner */}
      <div className="bg-[#FAF9FC] border border-[#EAE6F2] rounded-2xl p-4.5 shadow-xs flex items-start gap-3.5">
        <div className="w-8 h-8 rounded-xl bg-white border border-[#D4C7F5] flex items-center justify-center text-[#5B4886] flex-shrink-0 mt-0.5">
          <Info className="w-4 h-4" />
        </div>
        <div className="space-y-0.5 text-xs">
          <h4 className="font-semibold text-xs text-[#30264A]">
            Certified Underwriting & Coverage Catalogue
          </h4>
          <p className="text-[#777181] leading-relaxed">
            All plans feature transparent coverage limits and verified Openverse policy imagery. Direct checkout binds through automated underwriting via the Aegis engine.
            To view existing active policies under your account, navigate to{' '}
            <button
              onClick={() => navigate('/policies')}
              className="text-[#5B4886] font-semibold hover:underline"
            >
              My Policies
            </button>.
          </p>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              selectedCategory === cat
                ? 'bg-[#5B4886] text-white shadow-xs'
                : 'bg-white border border-[#EAE6F2] text-[#777181] hover:text-[#30264A] hover:bg-[#FAF9FC]'
            }`}
          >
            {cat !== 'ALL' && getCategoryIcon(cat)}
            <span>{cat === 'ALL' ? 'All Insurance Plans' : `${cat} Insurance`}</span>
          </button>
        ))}
      </div>

      {/* Responsive Product Grid: Desktop: 3 cols, Tablet: 2 cols, Mobile: 1 col */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProducts.map((product) => {
          const cover = getProductImage(product);

          return (
            <div
              key={product.id}
              className="group bg-white rounded-2xl border border-[#EAE6F2] hover:border-[#D4C7F5] shadow-xs hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col justify-between"
            >
              <div>
                {/* 16:10 Landscape Cover Image */}
                <div className="relative aspect-[16/10] bg-[#FAF9FC] overflow-hidden">
                  {cover?.imageUrl ? (
                    <img
                      src={cover.thumbnailUrl || cover.imageUrl}
                      alt={cover.title || product.name}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-103"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-[#F7F6FA] text-[#777181]">
                      <ImageIcon size={24} className="text-[#8E8A98]" />
                    </div>
                  )}

                  {/* Category Pill Overlay */}
                  <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-md bg-[#5B4886]/90 backdrop-blur-xs text-white text-[10px] font-bold tracking-wider uppercase shadow-xs flex items-center gap-1">
                    {getCategoryIcon(product.category)}
                    <span>{product.category}</span>
                  </span>
                </div>

                {/* Card Body */}
                <div className="p-5 space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-[#30264A] group-hover:text-[#5B4886] transition-colors leading-tight line-clamp-1">
                      {product.name}
                    </h3>
                    <p className="text-xs text-[#777181] mt-1 line-clamp-2 leading-relaxed">
                      {product.tagline}
                    </p>
                  </div>

                  {/* Pricing & Coverage Strip */}
                  <div className="p-3 rounded-xl bg-[#FAF9FC] border border-[#EAE6F2] flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-[#777181] uppercase font-semibold tracking-wider block">Max Coverage</span>
                      <span className="text-xs font-bold text-[#30264A]">
                        {product.coverageCeiling}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-[#777181] uppercase font-semibold tracking-wider block">Est. Premium</span>
                      <span className="text-xs font-bold text-[#5B4886]">
                        {product.premiumEstimate}
                        <span className="text-[10px] text-[#777181] font-normal">
                          /{product.billingFrequency}
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Core Highlights */}
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold text-[#777181] uppercase tracking-wider block">
                      Core Highlights
                    </span>
                    <ul className="space-y-1.5 text-xs text-[#30264A]">
                      {product.benefits.slice(0, 3).map((b, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                          <span className="line-clamp-1 text-[11px]">{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Actions Footer */}
              <div className="p-5 pt-0">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setDetailProduct(product)}
                  className="w-full text-xs font-semibold hover:bg-[#F0EDFF] hover:text-[#5B4886] hover:border-[#D4C7F5] transition-all cursor-pointer"
                >
                  View Full Specifications
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Product Detail Modal */}
      {detailProduct && (
        <Modal
          isOpen={Boolean(detailProduct)}
          onClose={() => setDetailProduct(null)}
          title={detailProduct.name}
        >
          <div className="space-y-5">
            {/* Modal Cover Image with Attribution */}
            {(() => {
              const cover = getProductImage(detailProduct);
              return (
                <div className="space-y-2">
                  <div className="relative aspect-[16/9] rounded-2xl overflow-hidden border border-[#EAE6F2] bg-[#FAF9FC]">
                    {cover?.imageUrl ? (
                      <img
                        src={cover.imageUrl}
                        alt={cover.title || detailProduct.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-[#777181]">
                        No cover visual
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-4 text-white">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded bg-[#5B4886] text-white">
                          {detailProduct.category}
                        </span>
                        {cover?.license && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white/20 backdrop-blur-xs text-white border border-white/30">
                            {cover.license} {cover.licenseVersion || ''}
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-bold mt-1.5">{detailProduct.name}</h3>
                    </div>
                  </div>

                  {/* Image Attribution Notice */}
                  {cover && (
                    <div className="px-2 text-[10px] text-[#777181] flex items-center justify-between">
                      <span>
                        Image:{' '}
                        {cover.creatorUrl ? (
                          <a
                            href={cover.creatorUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#5B4886] hover:underline inline-flex items-center gap-0.5"
                          >
                            {cover.creator || 'Openverse Contributor'}
                            <ExternalLink size={9} />
                          </a>
                        ) : (
                          <span>{cover.creator || 'Openverse Contributor'}</span>
                        )}
                      </span>
                      {cover.licenseUrl && (
                        <a
                          href={cover.licenseUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#5B4886] hover:underline inline-flex items-center gap-0.5"
                        >
                          CC License Deed
                          <ExternalLink size={9} />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            <div>
              <p className="text-xs text-[#777181] leading-relaxed">
                {detailProduct.description}
              </p>
            </div>

            {/* Key Metrics */}
            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#FAF9FC] border border-[#EAE6F2] text-xs">
              <div>
                <span className="text-[#777181] block mb-0.5 text-[11px]">Maximum Coverage Ceiling</span>
                <span className="text-sm font-bold text-[#30264A]">
                  {detailProduct.coverageCeiling}
                </span>
              </div>
              <div>
                <span className="text-[#777181] block mb-0.5 text-[11px]">Estimated Premium</span>
                <span className="text-sm font-bold text-[#5B4886]">
                  {detailProduct.premiumEstimate}{' '}
                  <span className="text-xs font-normal text-[#777181]">
                    / {detailProduct.billingFrequency}
                  </span>
                </span>
              </div>
            </div>

            {/* Benefits */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-[#30264A] uppercase tracking-wider">
                Included Benefits & Coverage
              </h4>
              <ul className="space-y-1.5 text-xs text-[#30264A]">
                {detailProduct.benefits.map((b, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Exclusions */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-[#30264A] uppercase tracking-wider">
                Exclusions & Moratoriums
              </h4>
              <ul className="space-y-1.5 text-xs text-[#777181]">
                {detailProduct.exclusions.map((e, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <XCircle className="w-3.5 h-3.5 text-rose-500 flex-shrink-0 mt-0.5" />
                    <span>{e}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Available Add-Ons */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-[#30264A] uppercase tracking-wider">
                Optional Riders & Add-ons
              </h4>
              <div className="flex flex-wrap gap-2">
                {detailProduct.addOns.map((addon, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1.5 px-3 py-1 text-xs rounded-lg bg-white border border-[#EAE6F2] text-[#30264A]"
                  >
                    <PlusCircle className="w-3.5 h-3.5 text-[#5B4886]" />
                    {addon}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-[#EAE6F2]">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setDetailProduct(null)}
              >
                Close
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setDetailProduct(null);
                  navigate('/help');
                }}
              >
                Request Assistance
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default BuyInsurancePage;
