export type ApiLabel = { id: string; name: string; color: string | null; created_at?: string; updated_at?: string };

export type LabelRef = { id: string; name: string };

export type Label = { id: string; name: string; color: string | null };

export type LabelRequestBody = { name: string; color: string };

export type CreateLabelInput = { name: string; color?: string };

export type FindLabelInput = { name: string };
