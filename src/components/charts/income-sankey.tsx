"use client";

import { useId } from "react";
import { sankey, sankeyLinkHorizontal } from "d3-sankey";
import type { SankeyDTO } from "@/lib/finance/dto";
import { formatCurrency } from "@/lib/utils";

const W = 760;
const H = 320;

export function IncomeSankey({ data }: { data: SankeyDTO }) {
  const uid = useId().replace(/[:]/g, "");
  if (!data.nodes.length || !data.links.length) {
    return <p className="text-sm text-muted-foreground">Not enough data for a flow yet.</p>;
  }

  const graph = sankey<{ name: string; color?: string }, object>()
    .nodeWidth(13)
    .nodePadding(16)
    .extent([
      [4, 8],
      [W - 4, H - 8],
    ])({
    nodes: data.nodes.map((d) => ({ ...d })),
    links: data.links.map((d) => ({ ...d })),
  });

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="overflow-visible">
        <defs>
          {graph.links.map((l, i) => {
            const s = l.source as unknown as { color?: string };
            const t = l.target as unknown as { color?: string };
            return (
              <linearGradient key={i} id={`lk-${uid}-${i}`} gradientUnits="userSpaceOnUse"
                x1={(l.source as unknown as { x1: number }).x1}
                x2={(l.target as unknown as { x0: number }).x0}
              >
                <stop offset="0%" stopColor={s.color ?? "#a78bfa"} stopOpacity={0.45} />
                <stop offset="100%" stopColor={t.color ?? "#a78bfa"} stopOpacity={0.45} />
              </linearGradient>
            );
          })}
        </defs>

        {graph.links.map((l, i) => (
          <path
            key={i}
            d={sankeyLinkHorizontal()(l) ?? undefined}
            fill="none"
            stroke={`url(#lk-${uid}-${i})`}
            strokeWidth={Math.max(1, l.width ?? 1)}
          />
        ))}

        {graph.nodes.map((n, i) => {
          const node = n as unknown as { x0: number; x1: number; y0: number; y1: number; name: string; color?: string; value?: number };
          const labelLeft = node.x0 > W / 2;
          return (
            <g key={i}>
              <rect
                x={node.x0}
                y={node.y0}
                width={node.x1 - node.x0}
                height={Math.max(1, node.y1 - node.y0)}
                rx={3}
                fill={node.color ?? "#a78bfa"}
                style={{ filter: `drop-shadow(0 0 5px ${node.color ?? "#a78bfa"}88)` }}
              />
              <text
                x={labelLeft ? node.x0 - 8 : node.x1 + 8}
                y={(node.y0 + node.y1) / 2}
                textAnchor={labelLeft ? "end" : "start"}
                dominantBaseline="middle"
                className="fill-foreground/80 text-[11px]"
              >
                {node.name}
                <tspan className="fill-muted-foreground" dx="6">
                  {formatCurrency(node.value ?? 0, { whole: true })}
                </tspan>
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
