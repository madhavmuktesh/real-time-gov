import { useMemo, useState } from 'react';
import { ChevronRight, Landmark, Map as MapIcon, MapPinned, Home, Building2, ChevronsDownUp, ChevronsUpDown } from 'lucide-react';
import { LiveDot } from '../ui/Feedback';

const LEVELS = [
  { key: 'state', label: 'State', icon: Landmark, tone: 'bg-brand-600 text-white' },
  { key: 'district', label: 'District', icon: MapIcon, tone: 'bg-brand-100 text-brand-700' },
  { key: 'mandal', label: 'Mandal', icon: MapPinned, tone: 'bg-accent-100 text-accent-700' },
  { key: 'village', label: 'Village', icon: Home, tone: 'bg-amber-100 text-amber-800' },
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
  <li className="relative pl-3 before:absolute before:left-0 before:top-1/2 before:h-px before:w-2.5 before:bg-slate-300">
    <button
      onClick={() => onSelect(office._id)}
      className={`flex w-full min-w-0 items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition ${
        active ? 'border-brand-300 bg-brand-50 shadow-glow' : 'border-slate-200 bg-white hover:border-brand-200 hover:bg-brand-50/50'
      }`}
    >
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100">
        <Building2 className="h-4 w-4 text-brand-700" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900">{office.officeName}</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-xs">
          <LiveDot status={office.availableCount ? 'Working' : 'Inactive'} size="h-1.5 w-1.5" />
          <span className={office.availableCount ? 'font-semibold text-emerald-700' : 'text-slate-500'}>
            {office.availableCount || 0}/{office.officerCount || 0} available
          </span>
        </span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
    </button>
  </li>
);

const TreeNode = ({ node, expanded, toggle, selectedId, onSelect }) => {
  const level = LEVELS[node.depth];
  const Icon = level.icon;
  const isOpen = expanded.has(node.id);
  const isLeafParent = node.depth === LEVELS.length - 1;

  return (
    <li className={node.depth > 0 ? 'relative pl-3 before:absolute before:left-0 before:top-[22px] before:h-px before:w-2.5 before:bg-slate-300' : ''}>
      <button
        onClick={() => toggle(node.id)}
        aria-expanded={isOpen}
        className="group flex w-full min-w-0 items-center gap-1.5 rounded-xl px-1 py-1.5 text-left transition hover:bg-slate-100"
      >
        <ChevronRight className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-90' : ''}`} />
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${level.tone}`}>
          <Icon className="h-3.5 w-3.5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold text-slate-900">{node.name}</span>
          <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-400">{level.label}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold text-slate-600" title="Offices">
            {node.total}
          </span>
          <span
            className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold ${node.available ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-50 text-slate-400'}`}
            title="Officers available now"
          >
            {node.available} live
          </span>
        </span>
      </button>

      {isOpen && (
        <ul className="relative ml-[11px] mt-1 space-y-1.5 border-l border-slate-300 pb-1 animate-fade-in">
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
        <div className="flex min-w-0 flex-wrap items-center gap-1 text-[11px] font-semibold text-slate-500">
          {LEVELS.map((l, i) => (
            <span key={l.key} className="flex items-center gap-1">
              {i > 0 && <ChevronRight className="h-3 w-3 text-slate-300" />}
              {l.label}
            </span>
          ))}
        </div>
        <button
          onClick={() => setExpanded(allOpen ? new Set() : new Set(allIds))}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-brand-700 transition hover:bg-brand-50"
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
