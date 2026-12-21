/**
 * v1 experience, from the brand profile §3 and §6 (CV + interview).
 * Dates are month precision ("YYYY-MM"). Where the source gives only a year or a
 * dash, the dates stay empty and the year goes in the description, so no month is
 * invented. Ahmed can add exact months in the admin.
 */
export type ExperienceSeed = {
  type: "education" | "internship" | "volunteering" | "achievement";
  title: string;
  organization: string;
  startDate?: string;
  endDate?: string;
  description?: string;
  credentialUrl?: string;
};

export const experienceSeeds: ExperienceSeed[] = [
  {
    type: "education",
    title: "B.Sc. Business Analytics",
    organization: "Egyptian Russian University (ERU)",
    description: "2021–2025. First cohort of the program: statistics, economics, programming and data analysis.",
  },
  { type: "internship", title: "Business Intelligence Intern", organization: "ACT", startDate: "2023-08", endDate: "2023-09" },
  {
    type: "internship",
    title: "Financial Analysis Trainee",
    organization: "EgyptAir",
    startDate: "2024-07",
    endDate: "2024-08",
    description: "Financial analysis with SAP.",
  },
  {
    type: "internship",
    title: "Cloud Native Intern",
    organization: "Vodafone",
    startDate: "2024-09",
    endDate: "2024-09",
    description: "OpenShift, Linux, Docker and VMware.",
  },
  {
    type: "volunteering",
    title: "Video editor, videographer and marketing manager",
    organization: "Entrepreneurship Club",
    description: "2022–2023. A new club at the university.",
  },
  { type: "volunteering", title: "Member", organization: "University Youth Parliament", description: "2023–2024." },
  {
    type: "achievement",
    title: "Gold Medal in Economics",
    organization: "International Olympiad of Financial Security, Russia",
    startDate: "2024-10",
    description: "600 participants from 36 countries.",
  },
  {
    type: "achievement",
    title: "1st place among graduation projects",
    organization: "College of Economics, Management & Business Technology, ERU",
    description: "2025. FRAUDX, built by a team of four.",
  },
  {
    type: "achievement",
    title: "IEEE ICCA 2025 co-author",
    organization: "IEEE ICCA 2025",
    credentialUrl: "https://ieeexplore.ieee.org/document/11430904",
    description: "A systematic review of machine-learning and deep-learning methods for credit-card fraud detection (77 studies, 2021–2024).",
  },
  {
    type: "achievement",
    title: "Presenter: Predicting Plane Delays Using ML",
    organization: "Cairo University Statistics Conference",
    description: "The youngest team at the conference.",
  },
  {
    type: "achievement",
    title: "ECPC: 64th in Egypt, 2nd in university",
    organization: "Egyptian Collegiate Programming Contest",
    startDate: "2023-10",
    description: "Team competition in C++.",
  },
];
