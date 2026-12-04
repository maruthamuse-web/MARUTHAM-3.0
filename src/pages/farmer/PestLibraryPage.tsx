import { Bug, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { DatasetIntegrationBanner } from "../../components/DatasetIntegrationBanner";
import { PageHeader } from "../../components/PageHeader";
import { subscribeDiseases } from "../../services/firestoreService";
import type { DiseaseInfo } from "../../types/marutham";

export function PestLibraryPage() {
  const [items, setItems] = useState<DiseaseInfo[]>([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = subscribeDiseases(
      (rows) => {
        setItems(rows);
        setLoading(false);
      },
      () => {
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((d) => {
      const typeOk = typeFilter === "All" || d.pathogenType === typeFilter;
      const searchOk =
        !q ||
        d.diseaseName.toLowerCase().includes(q) ||
        d.affectedCrop.toLowerCase().includes(q) ||
        d.symptoms.toLowerCase().includes(q);
      return typeOk && searchOk;
    });
  }, [items, search, typeFilter]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <PageHeader
        title="Pest and Weed Library"
        subtitle="Browse common crop pests, fungal diseases, and field weeds with organic and chemical control options."
      />

      <div className="rounded-2xl border border-[#DCE8DC] bg-white p-4 mb-6 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#5E7263] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search pest, disease, crop, or symptom..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#CBD8CB] text-sm min-h-[44px]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {["All", "Fungal", "Bacterial", "Viral", "Pest"].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold min-h-[40px] whitespace-nowrap ${
                typeFilter === t
                  ? "bg-[#14532D] text-white"
                  : "bg-[#F4F9F4] text-[#334438] hover:bg-[#EAF5EC]"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[#DCE8DC] bg-white p-8 text-sm text-[#4B5E50]">
          Loading pest & disease library...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#DCE8DC] bg-white p-8 text-sm text-[#4B5E50]">
          {items.length === 0
            ? "No pest or disease records published in Firestore yet. Sign in to the Administrator Console once to initialize records."
            : "No pest or disease records match your filter."}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((item) => (
            <article key={item.id} className="rounded-2xl border border-[#DCE8DC] bg-white p-6 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#166534]">
                    {item.affectedCrop} · {item.pathogenType} · Severity: {item.severity}
                  </p>
                  <h2 className="font-display text-xl font-bold text-[#0F1F14] mt-0.5">
                    {item.diseaseName}
                  </h2>
                </div>
                <Bug className="w-5 h-5 text-[#16A34A] shrink-0" />
              </div>

              <div className="text-sm space-y-2 pt-2 border-t border-[#EEF4EE]">
                <p>
                  <span className="font-semibold text-[#0F1F14]">Symptoms: </span>
                  <span className="text-[#334438]">{item.symptoms}</span>
                </p>
                <p>
                  <span className="font-semibold text-[#14532D]">Organic Control: </span>
                  <span className="text-[#334438]">{item.organicRemedy}</span>
                </p>
                {item.chemicalRemedy && (
                  <p>
                    <span className="font-semibold text-[#0F1F14]">Chemical Control: </span>
                    <span className="text-[#334438]">{item.chemicalRemedy}</span>
                  </p>
                )}
                {item.preventionSteps && (
                  <p>
                    <span className="font-semibold text-[#0F1F14]">Prevention: </span>
                    <span className="text-[#4B5E50]">{item.preventionSteps}</span>
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <DatasetIntegrationBanner moduleName="Pest and Weed Library" />
    </div>
  );
}
