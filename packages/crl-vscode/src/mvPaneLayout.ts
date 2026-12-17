// REFACTOR:grounded: MV support panes share a compact default; the tree owns the remaining width.
export interface EditorLayoutGroup { size?: number; groups?: EditorLayoutGroup[] }
export interface EditorLayout { orientation: number; groups: EditorLayoutGroup[] }
export interface LayoutPanel { identity: object; column: number | undefined }
export interface MvLayoutSnapshot {
  epoch: string;
  tree: LayoutPanel;
  reviewer?: LayoutPanel;
  support: LayoutPanel[];
  groups: LayoutPanel[];
}

/** REFACTOR:grounded: nest only adjacent reviewer/tree leaves, without moving tabs or changing leaf count.
 * VS Code getEditorLayout serializes group sizes from grid box dimensions (CSS pixels).
 */
export function compactMvLayout(layout: EditorLayout, treeColumn: number, supportColumns: number[],reviewerColumn?:number): EditorLayout | undefined {
  const columns = [treeColumn, ...supportColumns];
  const all = reviewerColumn===undefined ? columns : [...columns,reviewerColumn];
  if (all.length<2 || new Set(all).size !== all.length || all.some(c => !Number.isInteger(c) || c < 1)) return;
  const copy: EditorLayout = structuredClone(layout);
  // VS Code splits the active row when a side panel opens beside a vertical stack.
  // Lift only owned horizontal leaves, preserving the tab order and the user's row heights.
  if (reviewerColumn !== undefined && reviewerColumn + 1 === treeColumn && supportColumns.length) {
    const root = copy.orientation === 1;
    const stacks = root ? [{ groups: copy.groups, size: undefined }] : copy.groups;
    const count = (g:EditorLayoutGroup):number => g.groups?.reduce((n,c)=>n+count(c),0) ?? 1;
    let offset = 0;
    for (const [i, stack] of stacks.entries()) {
      const [top,bottom] = stack.groups ?? [];
      const left = top?.groups ?? [], right = bottom?.groups ?? [];
      const width = (row:EditorLayoutGroup[]) => row.reduce((n,g)=>n+(g.size??0),0);
      const owned = Array.from({length:count(stack)},(_,j)=>offset+j+1);
      if (stack.groups?.length===2 && (left.length || right.length)
          && ![...left,...right].some(g=>g.groups) && owned.every(c=>all.includes(c))
          && offset+Math.max(left.length,1)===reviewerColumn) {
        const total=stack.size??Math.max(width(left),width(right));
        if (!(total>1 && top.size && bottom.size)) return;
        const panes = [...left.slice(0,-1), {groups:[{size:top.size},{size:bottom.size}]}, ...right.slice(1)];
        const columns = panes.map(g=>({...g,size:total/panes.length}));
        if (root) { copy.orientation=0; copy.groups=columns; }
        else copy.groups.splice(i,1,...columns);
        break;
      }
      offset+=count(stack);
    }
  }
  let column = 0, changed = false;
  function visit(groups: EditorLayoutGroup[], orientation: number): void {
    const leaves = new Map<number, EditorLayoutGroup>();
    for (const group of groups) {
      if (group.groups && orientation===0 && group.groups.length===2 && group.groups.every(g=>!g.groups)
          && column+1===reviewerColumn && column+2===treeColumn) {
        column+=2;
        leaves.set(column,group);
      } else if (group.groups) visit(group.groups, 1 - orientation);
      else leaves.set(++column, group);
    }
    if (orientation !== 0 || !columns.every(c => leaves.has(c))) return;
    const top=reviewerColumn===undefined ? undefined : leaves.get(reviewerColumn);
    const tree=leaves.get(treeColumn)!;
    if(top && reviewerColumn!+1===treeColumn && groups.indexOf(top)+1===groups.indexOf(tree) && top.size && tree.size){
      // VS Code clamps fractional heights to a single tab strip. Start the reviewer near the
      // old header height (about 29% on a typical window). Respect existing vertical splits.
      const stack={size:top.size+tree.size,groups:[{size:240},{size:590}]};
      groups.splice(groups.indexOf(top),2,stack);
      leaves.set(treeColumn,stack);
      changed=true;
    }
    if (!supportColumns.length) return;
    const owned = columns.map(c => leaves.get(c)!);
    if (owned.some(g => !Number.isFinite(g.size) || g.size! <= 1)) return;
    const total = owned.reduce((sum, g) => sum + g.size!, 0);
    // Reserve the tree's useful working area where possible, sharing constrained space equally.
    const supportWidth = Math.min(380, Math.max(Math.min(220, total / columns.length), (total - 500) / supportColumns.length));
    owned[0].size = total - supportWidth * supportColumns.length;
    for (const group of owned.slice(1)) group.size = supportWidth;
    changed = true;
  }
  visit(copy.groups, copy.orientation);
  return (changed || copy.orientation!==layout.orientation) && JSON.stringify(copy) !== JSON.stringify(layout) ? copy : undefined;
}

const samePanels = (a: LayoutPanel[], b: LayoutPanel[]) => a.length === b.length && a.every((p, i) => p.identity === b[i].identity && p.column === b[i].column);
const sameTopology = (a: MvLayoutSnapshot | undefined, b: MvLayoutSnapshot | undefined) => a === b || (!!a && !!b
  && a.reviewer?.identity===b.reviewer?.identity && a.reviewer?.column===b.reviewer?.column
  && samePanels([a.tree, ...a.support], [b.tree, ...b.support]) && samePanels(a.groups, b.groups));
const sameSnapshot = (a: MvLayoutSnapshot, b: MvLayoutSnapshot | undefined) => !!b && a.epoch === b.epoch && sameTopology(a, b);

/** Lifecycle requests are coalesced and serialized. Focus-only tab events and ordinary row updates do nothing. */
export function createMvPaneLayout(
  snapshot: () => MvLayoutSnapshot | undefined,
  command: <T>(name: string, value?: EditorLayout) => PromiseLike<T>,
  report: (error: unknown) => void,
) {
  let revision = 0, disposed = false, running = false, timer: ReturnType<typeof setTimeout> | undefined;
  let topology = snapshot();
  const request = () => {
    ++revision;
    if (disposed || running) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { timer = undefined; void run(); }, 40);
  };
  async function run(): Promise<void> {
    if (disposed || running) return;
    running = true;
    const mine = revision;
    try {
      const before = snapshot();
      if (!before || before.tree.column === undefined) return;
      topology = before;
      const layout = await command<EditorLayout>('vscode.getEditorLayout');
      if (disposed || mine !== revision || !sameSnapshot(before, snapshot())) return;
      const count = (groups: EditorLayoutGroup[]): number => groups.reduce((n, g) => n + (g.groups ? count(g.groups) : 1), 0);
      if (!layout?.groups || count(layout.groups) !== before.groups.length) return;
      const next = compactMvLayout(layout, before.tree.column, before.support.flatMap(p => p.column === undefined ? [] : [p.column]),before.reviewer?.column);
      if (next) await command('vscode.setEditorLayout', next);
    } catch (error) { if (!disposed) report(error); }
    finally { running = false; if (!disposed && mine !== revision) request(); }
  }
  return {
    request,
    groupsChanged() {
      const next = snapshot();
      if (sameTopology(topology, next)) return;
      topology = next;
      request();
    },
    dispose() { disposed = true; ++revision; if (timer) clearTimeout(timer); },
  };
}
