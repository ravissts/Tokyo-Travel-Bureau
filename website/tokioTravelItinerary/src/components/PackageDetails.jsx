import { Check, Info, X } from "lucide-react";
import formatRichText from "../utils/formatRichText";

function PackageDetails({ details = {} }) {
  const inclusions = details.inclusions;
  const exclusions = details.exclusions;
  const importantPoints = details.importantPoints;

  const hasContent = (value) => {
    if (Array.isArray(value)) return value.length > 0;
    return typeof value === "string" && value.trim().length > 0;
  };

  const renderContent = (value) => {
    if (!hasContent(value)) return null;

    const html = Array.isArray(value)
      ? value.map((item) => `<p>${item}</p>`).join("")
      : value;

    return (
      <div
        className="travel-rich-text type-copy text-slate-800 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_strong]:font-semibold"
        dangerouslySetInnerHTML={{
          __html: formatRichText(html),
        }}
      />
    );
  };

  const sections = [
    { title: "Inclusions", content: inclusions, icon: Check, variant: "inclusions" },
    { title: "Exclusions", content: exclusions, icon: X, variant: "exclusions" },
    { title: "Important Information", content: importantPoints, icon: Info, variant: "important" },
  ];

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] gap-3 sm:gap-4 print:block">
      {sections.map(
        ({ title, content, icon: Icon, variant }) =>
          hasContent(content) && (
            <section
              key={variant}
              data-category={variant}
              className="package-card travel-card min-h-36 print:mb-3"
            >
              <h4 className="mb-2 flex items-center gap-2 type-heading text-travel-card-title text-(--package-accent)">
                <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-(--package-accent) text-white">
                  <Icon size={16} strokeWidth={2.5} />
                </span>
                {title}
              </h4>

              {renderContent(content)}
            </section>
          )
      )}
    </div>
  );
}

export default PackageDetails;
