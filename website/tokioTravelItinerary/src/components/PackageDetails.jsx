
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
        className="travel-rich-text type-copy text-slate-600 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:font-semibold [&_strong]:text-slate-800"
        dangerouslySetInnerHTML={{
          __html: formatRichText(html),
        }}
      />
    );
  };

  const sections = [
    { title: "Inclusions", content: inclusions },
    { title: "Exclusions", content: exclusions },
    { title: "Important Information", content: importantPoints },
  ];

  return (
    <div className="space-y-2.5 sm:space-y-3">
      {sections.map(
        (section) =>
          hasContent(section.content) && (
            <section
              key={section.title}
              className="travel-card w-full"
            >
              <h4 className="mb-1.5 border-b border-slate-200 pb-1.5 type-heading text-travel-card-title text-[#063d54]">
                {section.title}
              </h4>

              {renderContent(section.content)}
            </section>
          )
      )}
    </div>
  );
}

export default PackageDetails;
