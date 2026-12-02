
import DOMPurify from "dompurify";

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
        className="travel-rich-text type-copy text-slate-600 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:mb-2 [&_p]:mb-2 [&_strong]:font-semibold [&_strong]:text-slate-800"
        dangerouslySetInnerHTML={{
          __html: DOMPurify.sanitize(html),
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
    <div className="space-y-4 sm:space-y-5">
      {sections.map(
        (section) =>
          hasContent(section.content) && (
            <section
              key={section.title}
              className="travel-card w-full"
            >
              <h4 className="mb-3 border-b border-slate-200 pb-3 font-serif text-xl font-semibold sm:text-2xl text-[#063d54]">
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
