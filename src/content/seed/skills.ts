/**
 * Brand profile §5: skills grouped by evidence, no levels or percentages.
 * `projects` lists seeded project slugs that prove the skill (only where §5 names one).
 */
export type SkillSeed = { group: string; skills: { name: string; projects?: string[] }[] };

const FRAUDX = "fraudx";
const RESUME = "resume-categorization";
const MINI_RAG = "mini-rag";
const NHANES = "predictive-health-nhanes";
const DASHBOARDS = "power-bi-dashboards";

export const skillSeeds: SkillSeed[] = [
  {
    group: "Languages",
    skills: [{ name: "Python", projects: [FRAUDX, RESUME, MINI_RAG] }, { name: "C++" }, { name: "R" }, { name: "HTML/CSS/JS (basic)" }],
  },
  {
    group: "ML / DL",
    skills: [
      { name: "scikit-learn", projects: [RESUME] },
      { name: "XGBoost", projects: [FRAUDX] },
      { name: "TensorFlow/Keras", projects: [FRAUDX, RESUME] },
      { name: "LSTM", projects: [FRAUDX, RESUME] },
      { name: "Autoencoders", projects: [FRAUDX] },
      { name: "DNN", projects: [FRAUDX] },
      { name: "CTGAN", projects: [FRAUDX] },
      { name: "statsmodels", projects: [NHANES] },
    ],
  },
  {
    group: "NLP / LLM",
    skills: [
      { name: "RAG", projects: [FRAUDX, MINI_RAG] },
      { name: "LangChain", projects: [FRAUDX] },
      { name: "FAISS", projects: [FRAUDX] },
      { name: "Gemini API", projects: [FRAUDX] },
      { name: "Embeddings", projects: [FRAUDX, MINI_RAG] },
      { name: "NLTK", projects: [RESUME] },
      { name: "TF-IDF", projects: [RESUME] },
    ],
  },
  {
    group: "Backend & Data",
    skills: [
      { name: "FastAPI", projects: [MINI_RAG] },
      { name: "MongoDB", projects: [MINI_RAG] },
      { name: "Streamlit", projects: [FRAUDX, RESUME] },
      { name: "Pandas" },
      { name: "NumPy" },
    ],
  },
  {
    group: "Analytics & BI",
    skills: [
      { name: "Power BI", projects: [DASHBOARDS] },
      { name: "Excel (Power Query/Pivot)", projects: [DASHBOARDS] },
      { name: "SPSS" },
      { name: "Minitab" },
      { name: "SAP" },
    ],
  },
  {
    group: "Platforms",
    skills: [{ name: "Git/GitHub" }, { name: "Docker" }, { name: "Linux" }, { name: "OpenShift" }, { name: "VMware" }],
  },
  {
    group: "Human",
    skills: [{ name: "Public speaking" }, { name: "Video storytelling" }, { name: "Marketing" }, { name: "Teamwork" }],
  },
];
