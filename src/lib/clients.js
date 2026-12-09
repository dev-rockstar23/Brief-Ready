import { base44 } from "@/api/base44Client";

export const CONTACT_METHODS = ["Email", "Slack", "WhatsApp", "Call"];

export function emptyClient() {
  return {
    name: "",
    company: "",
    email: "",
    preferred_contact: "Email",
    preferences: "",
  };
}

function stripBuiltIns(record) {
  const { id, created_date, updated_date, created_by_id, created_by, ...data } = record;
  return data;
}

export async function listClients() {
  return base44.entities.ClientProfile.list("-created_date", 100);
}

export async function saveClient(client) {
  const data = stripBuiltIns(client);
  if (client.id) return base44.entities.ClientProfile.update(client.id, data);
  return base44.entities.ClientProfile.create(data);
}

export async function removeClient(id) {
  return base44.entities.ClientProfile.delete(id);
}