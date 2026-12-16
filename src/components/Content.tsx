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
            // Largura estreita: cada linha vira um registro empilhado com rótulos (DS-22),
            // sem rolagem horizontal; papéis ARIA preservam a semântica de tabela.
            return (
              <div key={index} role="table" aria-label={block.caption} className="type-body-ui">
                <p className="type-meta pb-2 text-left text-fg-muted">{block.caption}</p>
                <div role="rowgroup" className="sr-only md:not-sr-only">
                  <div role="row" className="md:grid md:grid-flow-col md:auto-cols-fr">
                    {block.headers.map((h) => (
                      <div
                        key={h}
                        role="columnheader"
                        className="type-label border border-line bg-selected px-3 py-2"
                      >
                        {h}
                      </div>
                    ))}
                  </div>
                </div>
                <div role="rowgroup">
                  {block.rows.map((row, r) => (
                    <div
                      key={r}
                      role="row"
                      className="mb-3 border border-line md:mb-0 md:grid md:grid-flow-col md:auto-cols-fr md:border-0"
                    >
                      {row.map((cell, c) => (
                        <div
                          key={c}
                          role="cell"
                          className="min-w-0 border-b border-line px-3 py-2 last:border-b-0 md:border md:border-t-0"
                        >
                          <span className="type-label block text-fg-muted md:sr-only">
                            {block.headers[c]}
                          </span>
                          {cell}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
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
