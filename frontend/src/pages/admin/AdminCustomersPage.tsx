import React, { useState, useEffect } from 'react';
import { policyService } from '../../services/policyService';
import { claimService } from '../../services/claimService';
import { Search, RefreshCw } from 'lucide-react';

interface CustomerSummary {
  name: string;
  policiesCount: number;
  totalCoverage: number;
  claimsCount: number;
  totalClaimed: number;
}

export const AdminCustomersPage: React.FC = () => {
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const [policies, claims] = await Promise.all([
        policyService.getPolicies(),
        claimService.getClaims(),
      ]);

      const map = new Map<string, CustomerSummary>();

      policies.forEach((p) => {
        const key = p.customerName || 'Unknown';
        const existing = map.get(key) || {
          name: key,
          policiesCount: 0,
          totalCoverage: 0,
          claimsCount: 0,
          totalClaimed: 0,
        };
        existing.policiesCount += 1;
        existing.totalCoverage += Number(p.coverageAmount) || 0;
        map.set(key, existing);
      });

      claims.forEach((c) => {
        const key = c.customerName || 'Unknown';
        const existing = map.get(key) || {
          name: key,
          policiesCount: 0,
          totalCoverage: 0,
          claimsCount: 0,
          totalClaimed: 0,
        };
        existing.claimsCount += 1;
        existing.totalClaimed += Number(c.claimAmount) || 0;
        map.set(key, existing);
      });

      setCustomers(Array.from(map.values()));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filtered = customers.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(
      val
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-[#EAE6F2]">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#30264A]">Platform Customer Directory</h1>
          <p className="text-sm text-[#777181] mt-1">
            Aggregated policyholders, active underwriting portfolios, and claim histories.
          </p>
        </div>
        <button
          onClick={loadCustomers}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#D4C7F5] bg-white text-[#5B4886] text-xs font-semibold hover:bg-[#F0EDFF] transition-all cursor-pointer shadow-xs self-start"
        >
          <RefreshCw size={14} />
          <span>Refresh Directory</span>
        </button>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-[#EAE6F2] shadow-xs">
        <div className="relative w-full md:w-80">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8E8A98]" />
          <input
            type="text"
            placeholder="Search customer name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-[#D4C7F5] bg-[#F7F6FA] focus:outline-none focus:border-[#5B4886] text-[#211D2B]"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#EAE6F2] shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-8 h-8 text-[#5B4886] animate-spin" />
            <p className="text-xs text-[#777181]">Compiling customer portfolios...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-xs text-[#777181]">No customer records located.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF9FC] border-b border-[#EAE6F2] text-[#777181] font-semibold uppercase tracking-wider">
                  <th className="py-3 px-6">Customer Name</th>
                  <th className="py-3 px-6">Policies Held</th>
                  <th className="py-3 px-6">Total Max Coverage</th>
                  <th className="py-3 px-6">Claims Filed</th>
                  <th className="py-3 px-6">Total Claimed Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE6F2]">
                {filtered.map((c, i) => (
                  <tr key={i} className="hover:bg-[#F7F6FA] transition-colors">
                    <td className="py-3.5 px-6 font-bold text-[#30264A] flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-[#F0EDFF] text-[#5B4886] font-bold flex items-center justify-center text-[10px]">
                        {c.name.slice(0, 2).toUpperCase()}
                      </div>
                      <span>{c.name}</span>
                    </td>
                    <td className="py-3.5 px-6 font-semibold text-[#211D2B]">
                      {c.policiesCount} policies
                    </td>
                    <td className="py-3.5 px-6 font-bold text-emerald-600">
                      {formatCurrency(c.totalCoverage)}
                    </td>
                    <td className="py-3.5 px-6 text-[#211D2B]">
                      {c.claimsCount} claims
                    </td>
                    <td className="py-3.5 px-6 font-bold text-[#30264A]">
                      {formatCurrency(c.totalClaimed)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminCustomersPage;
