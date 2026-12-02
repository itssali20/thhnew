import type { FlatCategoryNode } from "@/lib/taxonomy";

/**
 * Regroups a flattened category list back into one section per root
 * department, for admin checklists that need each department to stay a
 * visible landmark while scrolling, rather than one continuous flat list
 * where a department added later (depth 0, sorted after the rest) can
 * silently sit below the fold with nothing marking where it starts.
 *
 * Client-safe (no "server-only" import), unlike src/lib/taxonomy.ts, so the
 * admin product forms (client components) can use it directly.
 */
export function groupByDepartment(
  flat: FlatCategoryNode[]
): { root: FlatCategoryNode; children: FlatCategoryNode[] }[] {
  const groups: { root: FlatCategoryNode; children: FlatCategoryNode[] }[] = [];
  for (const node of flat) {
    if (node.depth === 0) {
      groups.push({ root: node, children: [] });
    } else {
      groups[groups.length - 1]?.children.push(node);
    }
  }
  return groups;
}
