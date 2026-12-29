// Sample data: the brief names the programs but gives no price, instalments or format.
export const PROGRAMS = {
  data_analytics: { name: "Master in Data Analytics", priceEur: 6000, instalments: true, inPersonCity: null },
  digital_marketing: { name: "Master in Digital Marketing", priceEur: 4500, instalments: true, inPersonCity: null },
  education_management: { name: "Master in Education Management", priceEur: 5000, instalments: false, inPersonCity: "Madrid" },
} as const;

export type ProgramId = keyof typeof PROGRAMS;
