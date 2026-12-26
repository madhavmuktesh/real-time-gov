import { useMemo, useState } from 'react';
import { ChevronRight, Building2, ChevronsDownUp, ChevronsUpDown } from 'lucide-react';
import { LiveDot } from '../ui/Feedback';

const LEVELS = [
  { key: 'state', label: 'State', tone: 'bg-forest-700 text-paper-50' },
  { key: 'district', label: 'District', tone: 'bg-forest-100 text-forest-800' },
  { key: 'mandal', label: 'Mandal', tone: 'bg-crop-100 text-crop-800' },
  { key: 'village', label: 'Village', tone: 'bg-brass-100 text-brass-800' },
];

/** Group offices into State → District → Mandal → Village → Office with rolled-up counts. */
const buildTree = (offices) => {
  const root = { children: new Map() };
  for (const office of offices) {
    let node = root;
    let path = '';
    LEVELS.forEach((level, depth) => {
      const name = office.location?.[level.key] || `Unknown ${level.label.toLowerCase()}`;
      path += `/${name}`;
      if (!node.children.has(name)) {
        node.children.set(name, { id: path, name, depth, children: new Map(), offices: [], total: 0, available: 0, officers: 0 });
      }
      node = node.children.get(name);
      node.total += 1;
      node.available += office.availableCount || 0;
      node.officers += office.officerCount || 0;
    });
    node.offices.push(office);
  }
  const toArray = (map) =>
    [...map.values()]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((n) => ({ ...n, children: toArray(n.children) }));
  return toArray(root.children);
};

const collectIds = (nodes, acc = []) => {
  for (const n of nodes) {
    acc.push(n.id);
    collectIds(n.children, acc);
  }
  return acc;
};

const OfficeLeaf = ({ office, active, onSelect }) => (
  <li className="relative pl-3 before:absolute before:left-0 before:top-1/2 before:h-px before:w-2.5 before:bg-ink-900/25">
    <button
      onClick={() => onSelect(office._id)}
      className={`flex min-h-[44px] w-full min-w-0 items-center gap-2 rounded-md border px-3 py-2 text-left transition ${
        active ? 'border-forest-600 bg-forest-50 shadow-[inset_3px_0_0_0_#1f482c]' : 'border-ink-900/10 bg-paper-50 hover:border-ink-900/25 hover:bg-white'
      }`}
    >
      <Building2 className="h-4 w-4 shrink-0 text-forest-700" />
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 font-serif text-[15px] font-semibold leading-snug text-ink-900">{office.officeName}</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-xs">
          <LiveDot status={office.availableCount ? 'Working' : 'Inactive'} size="h-1.5 w-1.5" />
          <span className={`font-mono tabular ${office.availableCount ? 'font-semibold text-forest-700' : 'text-ink-500'}`}>
            {office.availableCount || 0}/{office.officerCount || 0}
          </span>
          <span className="text-ink-500">available</span>
        </span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-ink-400" />
    </button>
  </li>
);

const TreeNode = ({ node, expanded, toggle, selectedId, onSelect }) => {
  const level = LEVELS[node.depth];
  const isOpen = expanded.has(node.id);
  const isLeafParent = node.depth === LEVELS.length - 1;

  return (
    <li className={node.depth > 0 ? 'relative pl-3 before:absolute before:left-0 before:top-[22px] before:h-px before:w-2.5 before:bg-ink-900/25' : ''}>
      <button
        onClick={() => toggle(node.id)}
        aria-expanded={isOpen}
        className="group flex min-h-[44px] w-full min-w-0 items-center gap-1.5 rounded-md px-1 py-1.5 text-left transition hover:bg-ink-900/5"
      >
        <ChevronRight className={`h-3.5 w-3.5 shrink-0 text-ink-400 transition-transform ${isOpen ? 'rotate-90' : ''}`} />
        <span className="min-w-0 flex-1">
          <span className={`inline-block rounded-sm px-1.5 py-px text-[9px] font-bold uppercase leading-[1.5] tracking-[0.16em] ${level.tone}`}>{level.label}</span>
          <span className="mt-0.5 block truncate text-sm font-semibold text-ink-900">{node.name}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] tabular">
          <span className="rounded-sm border border-ink-900/10 bg-paper-50 px-1.5 py-0.5 font-semibold text-ink-600" title="Offices">
            {node.total}
          </span>
          <span
            className={`rounded-sm px-1.5 py-0.5 font-semibold ${node.available ? 'bg-forest-700 text-paper-50' : 'border border-ink-900/10 text-ink-400'}`}
            title="Officers available now"
          >
            {node.available} in
          </span>
        </span>
      </button>

      {isOpen && (
        <ul className="relative ml-[11px] mt-1 animate-fade-in space-y-1.5 border-l border-ink-900/25 pb-1">
          {isLeafParent
            ? node.offices.map((o) => <OfficeLeaf key={o._id} office={o} active={o._id === selectedId} onSelect={onSelect} />)
            : node.children.map((child) => (
                <TreeNode key={child.id} node={child} expanded={expanded} toggle={toggle} selectedId={selectedId} onSelect={onSelect} />
              ))}
        </ul>
      )}
    </li>
  );
};

/**
 * Offices as an expandable hierarchy. Remount it (via `key`) when the search
 * changes so the default expansion is recalculated for the new results.
 */
const OfficeFlowchart = ({ offices, selectedId, onSelect }) => {
  const tree = useMemo(() => buildTree(offices), [offices]);
  const allIds = useMemo(() => collectIds(tree), [tree]);

  // Small result sets open fully; large ones open the first branch only
  const [expanded, setExpanded] = useState(() => {
    if (offices.length <= 12) return new Set(allIds);
    const ids = new Set();
    let nodes = tree;
    while (nodes.length) {
      ids.add(nodes[0].id);
      nodes = nodes[0].children;
    }
    return ids;
  });

  const toggle = (id) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const allOpen = expanded.size >= allIds.length;

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-500">
          {LEVELS.map((l, i) => (
            <span key={l.key} className="flex items-center gap-1">
              {i > 0 && <ChevronRight className="h-3 w-3 text-ink-300" />}
              {l.label}
            </span>
          ))}
        </div>
        <button
          onClick={() => setExpanded(allOpen ? new Set() : new Set(allIds))}
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-md px-2 text-[11px] font-bold uppercase tracking-[0.1em] text-forest-700 transition hover:bg-forest-50"
        >
          {allOpen ? <ChevronsDownUp className="h-3.5 w-3.5" /> : <ChevronsUpDown className="h-3.5 w-3.5" />}
          {allOpen ? 'Collapse' : 'Expand'} all
        </button>
      </div>
      <ul className="space-y-1.5 overflow-x-hidden lg:max-h-[calc(100vh-420px)] lg:min-h-[240px] lg:overflow-y-auto lg:pr-1" aria-label="Offices by location">
        {tree.map((node) => (
          <TreeNode key={node.id} node={node} expanded={expanded} toggle={toggle} selectedId={selectedId} onSelect={onSelect} />
        ))}
      </ul>
    </div>
  );
};

export default OfficeFlowchart;
