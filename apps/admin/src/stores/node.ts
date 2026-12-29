"use client";

import {
  getServerNodeList as filterNodeList,
  getServerNodeTags as queryNodeTag,
} from "@workspace/ui/services/admin/admin";
import { create } from "zustand";
import { fetchAllPaginated } from "./pagination";

interface NodeState {
  // Actions
  fetchNodes: () => Promise<void>;
  fetchTags: () => Promise<void>;
  getAllAvailableTags: () => string[];

  // Getters
  getNodeById: (nodeId: string | number) => API.Node | undefined;
  getNodesByTag: (tag: string) => API.Node[];
  getNodesWithoutGroups: () => API.Node[];
  getNodesWithoutTags: () => API.Node[];
  getNodeTags: () => string[];
  isProtocolUsedInNodes: (
    serverId: string | number,
    protocolType: string,
    protocolId?: string | number
  ) => boolean;
  isServerReferencedByNodes: (serverId: string | number) => boolean;
  loaded: boolean;
  loadedTags: boolean;
  loadFailed: boolean;

  // Loading states
  loading: boolean;
  loadingTags: boolean;
  // Data
  nodes: API.Node[];
  tags: string[];
}

export const useNodeStore = create<NodeState>((set, get) => ({
  // Initial state
  nodes: [],
  tags: [],
  loading: false,
  loadingTags: false,
  loaded: false,
  loadFailed: false,
  loadedTags: false,

  // Actions
  fetchNodes: async () => {
    if (get().loading) return;

    set({ loading: true });
    try {
      const nodes = await fetchAllPaginated(filterNodeList);
      set({
        nodes,
        loaded: true,
        loadFailed: false,
      });
    } catch {
      set({ loaded: true, loadFailed: true });
    } finally {
      set({ loading: false });
    }
  },

  fetchTags: async () => {
    if (get().loadingTags) return;

    set({ loadingTags: true });
    try {
      const { data } = await queryNodeTag();
      set({
        tags: data?.data?.tags || [],
        loadedTags: true,
      });
    } catch {
      // Handle error silently
      set({ loadedTags: true });
    } finally {
      set({ loadingTags: false });
    }
  },

  // Getters
  getNodeById: (nodeId: string | number) =>
    get().nodes.find((n) => String(n.id) === String(nodeId)),

  isProtocolUsedInNodes: (
    serverId: string | number,
    protocolType: string,
    protocolId?: string | number
  ) =>
    get().nodes.some(
      (node) =>
        String(node.server_id) === String(serverId) &&
        node.protocol === protocolType &&
        (!protocolId || String(node.protocol_id) === String(protocolId))
    ),

  isServerReferencedByNodes: (serverId: string | number) =>
    get().nodes.some((node) => String(node.server_id) === String(serverId)),

  getNodesByTag: (tag: string) =>
    get().nodes.filter((node) => (node.tags || []).includes(tag)),

  getNodesWithoutTags: () =>
    get().nodes.filter((node) => (node.tags || []).length === 0),

  getNodesWithoutGroups: () =>
    get().nodes.filter((node) => {
      const groupIds = (node as any).node_group_ids;
      return !groupIds || groupIds.length === 0;
    }),

  getNodeTags: () =>
    Array.from(
      new Set(
        get()
          .nodes.flatMap((node) => (Array.isArray(node.tags) ? node.tags : []))
          .filter(Boolean)
      )
    ) as string[],

  getAllAvailableTags: () => {
    const nodeExtractedTags = get().getNodeTags();
    const allApiTags = get().tags;
    return Array.from(new Set([...allApiTags, ...nodeExtractedTags])).filter(
      Boolean
    );
  },
}));

export const useNode = () => {
  const store = useNodeStore();

  // Auto-fetch nodes and tags
  if (!(store.loaded || store.loading)) {
    store.fetchNodes();
  }
  if (!(store.loadedTags || store.loadingTags)) {
    store.fetchTags();
  }

  return {
    nodes: store.nodes,
    tags: store.tags,
    loading: store.loading,
    loadingTags: store.loadingTags,
    loaded: store.loaded,
    loadFailed: store.loadFailed,
    loadedTags: store.loadedTags,
    fetchNodes: store.fetchNodes,
    fetchTags: store.fetchTags,
    getNodeById: store.getNodeById,
    isProtocolUsedInNodes: store.isProtocolUsedInNodes,
    isServerReferencedByNodes: store.isServerReferencedByNodes,
    getNodesByTag: store.getNodesByTag,
    getNodesWithoutTags: store.getNodesWithoutTags,
    getNodesWithoutGroups: store.getNodesWithoutGroups,
    getNodeTags: store.getNodeTags,
    getAllAvailableTags: store.getAllAvailableTags,
  };
};

export default useNodeStore;
