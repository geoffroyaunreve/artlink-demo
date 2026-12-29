export type Material = {
  id: string;
  name: string;
  size: number;
  created_at: string;
  category: string | null;
  reusable: boolean;
};

export type ApplicationStep = { item_id: string; state: "done" | "excluded" };
export type Attachment = { item_id: string; material_id: string; auto?: boolean };
export type LinkChoice = { item_id: string; material_id: string; linked: boolean };
