// Static metadata for each source connector the UI knows about.
// Extend this as new connectors are added to data_connectors/registry.py.

export interface SourceMeta {
  id: string;
  name: string;
  description: string;
  category: string;
  fields: CredentialField[];
}

export interface CredentialField {
  key: string;
  label: string;
  placeholder?: string;
  type?: "text" | "password";
}

export const SOURCES: SourceMeta[] = [
  {
    id: "razorpay",
    name: "Razorpay",
    description: "Sync orders, customers, and payments from Razorpay.",
    category: "Payments",
    fields: [
      { key: "api_key", label: "API Key", placeholder: "rzp_live_xxx" },
      { key: "api_secret", label: "API Secret", type: "password" },
    ],
  },
  {
    id: "kapture",
    name: "Kapture CRM",
    description: "Sync support tickets and customer records from Kapture.",
    category: "CRM",
    fields: [
      { key: "api_key", label: "API Key", type: "password" },
      { key: "base_url", label: "Base URL", placeholder: "https://your-tenant.kapturecrm.com" },
    ],
  },
];

export function getSource(id: string): SourceMeta | undefined {
  return SOURCES.find((s) => s.id === id);
}
