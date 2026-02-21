type ContentBlock =
  | { type: "paragraph"; content: string }
  | {
      type: "section";
      title: string;
      paragraphs?: string[];
      content?: { subtitle: string; items: string[] }[];
    };

const ContentRenderer = ({ blocks }: { blocks: ContentBlock[] }) => (
  <div className="bg-white border-2 border-[#d4e8d4] p-10 md:p-12 mb-16">
    {blocks.map((block, index) => {
      if (block.type === "paragraph") {
        return (
          <p key={index} className="text-lg leading-relaxed mb-8 text-[#2d3a2d]">
            {block.content}
          </p>
        );
      }

      if (block.type === "section") {
        return (
          <div key={index} className="mt-14 pt-10 border-t-2 border-[#e8f5e9]">
            <h2 className="text-3xl font-black mb-8 uppercase tracking-tight section-heading display-font text-[#1a1f1a]">
              {block.title}
            </h2>

            {block.paragraphs?.map((p, i) => (
              <p key={i} className="text-lg leading-relaxed mb-5 text-[#2d3a2d]">
                {p}
              </p>
            ))}

            {block.content && (
              <div className="grid sm:grid-cols-2 gap-6 mt-2">
                {block.content.map((sub, i) => (
                  <div key={i} className="p-6 bg-[#f0faf0] border border-[#c8e6c9]">
                    <h3 className="text-sm font-black mb-4 uppercase tracking-widest text-[#3A9542]">
                      {sub.subtitle}
                    </h3>
                    <ul className="space-y-3">
                      {sub.items.map((item, j) => (
                        <li key={j} className="flex items-start bullet-item text-sm text-[#2d3a2d]">
                          <span className="leading-relaxed">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      }

      return null;
    })}
  </div>
);

export { ContentRenderer };
