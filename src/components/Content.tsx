import { Link } from 'react-router-dom';
import type { Block } from '../domain/content/schema.ts';

/** Renderiza blocos de conteúdo autoral como elementos React; nenhuma marcação é interpretada. */
export function ContentBlocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="flex flex-col gap-3">
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'p':
            return (
              <p key={index} className="type-body-reading reading">
                {block.text}
              </p>
            );
          case 'h3':
            return (
              <h3 key={index} className="type-subsection-title mt-2">
                {block.text}
              </h3>
            );
          case 'ul':
            return (
              <ul key={index} className="type-body-reading reading list-disc pl-6">
                {block.items.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            );
          case 'table':
            return (
              <div key={index} className="overflow-x-auto">
                <table className="type-body-ui w-full min-w-[32rem] border-collapse text-left">
                  <caption className="type-meta pb-2 text-left text-fg-muted">
                    {block.caption}
                  </caption>
                  <thead>
                    <tr>
                      {block.headers.map((h) => (
                        <th
                          key={h}
                          scope="col"
                          className="type-label border border-line bg-selected px-3 py-2 align-top"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, r) => (
                      <tr key={r}>
                        {row.map((cell, c) => (
                          <td key={c} className="border border-line px-3 py-2 align-top">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
        }
      })}
    </div>
  );
}

export interface RelatedItem {
  label: string;
  to: string;
  kind: string;
}

/** DS-14: conteúdos relacionados, apenas com destinos existentes. */
export function RelatedContent({ items }: { items: RelatedItem[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="relacionados" className="mt-8">
      <h2 id="relacionados" className="type-section-title mb-3">
        Conteúdos relacionados
      </h2>
      <ul className="divide-y divide-line rounded-panel border border-line bg-surface">
        {items.map((item) => (
          <li key={item.to} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <Link to={item.to} className="link type-label">
              {item.label}
            </Link>
            <span className="type-meta text-fg-muted">{item.kind}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
