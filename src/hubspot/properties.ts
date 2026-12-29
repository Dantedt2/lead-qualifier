// Custom HubSpot properties. Location and price are not here: they use the built-in `city` and deal `amount`.
// An empty value means the lead has not answered yet.

export type Property = {
  name: string;
  label: string;
  description: string;
  type: "enumeration" | "string";
  fieldType: "select" | "textarea";
  options?: { value: string; label: string }[];
};

const PROGRAM_OF_INTEREST: Property = {
  name: "program_of_interest",
  label: "Program of interest",
  description: "Program the lead wants to study.",
  type: "enumeration",
  fieldType: "select",
  options: [
    { value: "data_analytics", label: "Master in Data Analytics" },
    { value: "digital_marketing", label: "Master in Digital Marketing" },
    { value: "education_management", label: "Master in Education Management" },
    { value: "not_offered", label: "Program not offered" },
  ],
};

export const CONTACT_PROPERTIES: Property[] = [
  {
    name: "qualification_status",
    label: "Qualification status",
    description: "Set by the AI agent. In progress: the lead started the chat but has no verdict yet.",
    type: "enumeration",
    fieldType: "select",
    options: [
      { value: "in_progress", label: "In progress" },
      { value: "qualified", label: "Qualified" },
      { value: "not_qualified", label: "Not qualified" },
    ],
  },
  {
    name: "qualification_reason",
    label: "Qualification reason",
    description: "Why the lead is qualified or not qualified.",
    type: "string",
    fieldType: "textarea",
  },
  {
    name: "education_level",
    label: "Highest education level",
    description: "Highest level the lead says they have completed.",
    type: "enumeration",
    fieldType: "select",
    options: [
      { value: "below_bachiller", label: "Below Bachiller" },
      { value: "bachiller", label: "Bachiller" },
      { value: "higher_vocational", label: "Higher vocational training (FP Grado Superior)" },
      { value: "university_degree", label: "University degree" },
      { value: "postgraduate", label: "Postgraduate" },
    ],
  },
  PROGRAM_OF_INTEREST,
  {
    name: "class_availability",
    label: "Availability",
    description: "When the lead can attend classes.",
    type: "enumeration",
    fieldType: "select",
    options: [
      { value: "morning", label: "Morning" },
      { value: "evening", label: "Evening" },
      { value: "both", label: "Morning or evening" },
      { value: "neither", label: "Neither" },
    ],
  },
  {
    name: "needs_economic_support",
    label: "Needs economic support",
    description: "Whether the lead needs a scholarship or other economic support.",
    type: "enumeration",
    fieldType: "select",
    options: [
      { value: "yes", label: "Yes" },
      { value: "no", label: "No" },
      { value: "installments_only", label: "No, but only in instalments" },
    ],
  },
  {
    name: "conversation_transcript",
    label: "Conversation transcript",
    description: "Current conversation with the AI agent. Earlier ones are in this property's history.",
    type: "string",
    fieldType: "textarea",
  },
];

export const DEAL_PROPERTIES: Property[] = [PROGRAM_OF_INTEREST];
