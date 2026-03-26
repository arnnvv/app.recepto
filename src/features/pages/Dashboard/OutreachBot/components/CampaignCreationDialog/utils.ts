import type { TemplateDrip, CreateDripRequest, ApiNode, ApiEdge } from "@services/api/backend";
import type { DripNode, DripEdge } from "@services/api/backend";

/** Build a CreateDripRequest from a TemplateDrip (preserves ids; used when saving an unsaved template). */
export function buildCreateDripRequestFromTemplate(source: TemplateDrip): CreateDripRequest {
  const nodes: DripNode[] = (source.nodes ?? []).map((apiNode: ApiNode) => ({
    id: apiNode.id,
    position: apiNode.position ?? { x: 0, y: 0 },
    label: apiNode.label,
    node_type: apiNode.node_type,
    channel: apiNode.channel,
    step_type: apiNode.step_type,
    automation_mode: apiNode.automation_mode,
    template_config: apiNode.template_config ?? undefined,
    conditions: apiNode.conditions,
  }));

  const edges: DripEdge[] = (source.edges ?? []).map((apiEdge: ApiEdge) => ({
    id: apiEdge.id,
    source: apiEdge.source,
    target: apiEdge.target,
    source_handle: apiEdge.source_handle ?? undefined,
    edge_type: apiEdge.edge_type,
    delay: apiEdge.delay ?? { days: 0, hours: 0, minutes: 0 },
    label: apiEdge.label ?? "",
  }));

  return {
    name: source.name ?? "",
    description: source.description ?? "",
    entry_node_id: source.entry_node_id ?? nodes[0]?.id ?? "",
    channels: source.channels ?? [],
    nodes,
    edges,
  };
}

/** Build a CreateDripRequest that clones the given TemplateDrip with new node/edge ids. */
export function buildCloneDripRequest(source: TemplateDrip): CreateDripRequest {
  const nodeIdMap = new Map<string, string>();
  const prefix = `node-copy-${Date.now()}`;
  source.nodes.forEach((n, i) => {
    nodeIdMap.set(n.id, `${prefix}-${i}`);
  });
  const mapNodeId = (id: string) => nodeIdMap.get(id) ?? id;

  const nodes: DripNode[] = source.nodes.map((apiNode: ApiNode) => ({
    id: mapNodeId(apiNode.id),
    position: apiNode.position,
    label: apiNode.label,
    node_type: apiNode.node_type,
    channel: apiNode.channel,
    step_type: apiNode.step_type,
    automation_mode: apiNode.automation_mode,
    template_config: apiNode.template_config ?? undefined,
    conditions: apiNode.conditions,
  }));

  const edges: DripEdge[] = source.edges.map((apiEdge: ApiEdge, i) => ({
    id: `edge-copy-${Date.now()}-${i}`,
    source: mapNodeId(apiEdge.source),
    target: mapNodeId(apiEdge.target),
    source_handle: apiEdge.source_handle ?? undefined,
    edge_type: apiEdge.edge_type,
    delay: apiEdge.delay,
    label: apiEdge.label,
  }));

  const entry_node_id = source.entry_node_id ? mapNodeId(source.entry_node_id) : (nodes[0]?.id ?? "");

  return {
    name: `Copy of ${source.name}`,
    description: source.description ?? "",
    entry_node_id,
    channels: source.channels ?? [],
    nodes,
    edges,
  };
}
