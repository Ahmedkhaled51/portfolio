/**
 * Real projects, from docs/discovery/2026-12-09-brand-profile.md §4.
 * Rules: FRAUDX is collaborative (team of four, every phase, no sole ownership);
 * metrics come from REAL test sets only; Mini-RAG is course-guided.
 * Unknown details stay empty: edit them in the admin, never guess.
 */
import type { ProjectFormValues } from "@/lib/validation/project";

export type ProjectSeed = { slug: string; publish: boolean; data: ProjectFormValues };

const GH = "https://github.com/Ahmedkhaled51";
const EU = "XGBoost · real test set · European dataset (285K transactions, 0.17% fraud)";
const SIM = "XGBoost · real test set · simulated dataset (1.8M transactions)";
const LSTM_EU = "LSTM · real test set · European dataset";

export const projectSeeds: ProjectSeed[] = [
  {
    slug: "fraudx",
    publish: true,
    data: {
      title: "FRAUDX: Intelligent Credit Card Fraud Detection",
      category: "ai_engineering",
      status: "completed",
      featured: true,
      year: "2024–2025",
      role: "Team member (AI & data science)",
      teamSize: 4,
      summary:
        "A team-built system that detects credit card fraud with ML and deep learning models, with a RAG chatbot on the Gemini API. 1st place among our college's graduation projects.",
      problem:
        "Fraud is rare (0.17% of transactions in the European dataset), so a model can look accurate while missing most of it. The goal is to catch fraud without burying analysts in false alarms.",
      motivation:
        "Our graduation project, and my first real AI project. It was also the first chatbot I helped build.",
      solution:
        "Supervised models (XGBoost, LSTM) and an autoencoder for anomaly detection, trained on a public European dataset and a large simulated dataset, with CTGAN used to generate synthetic fraud cases. A RAG chatbot (LangChain, FAISS, Gemini API) and a Streamlit app sit on top.",
      architecture: "",
      contribution:
        "This was a collaborative project by a team of four. We worked together across every phase: research, data preparation, modeling, the RAG chatbot, evaluation and the write-up. The research also led to a co-authored systematic review published at IEEE ICCA 2025.",
      results:
        "1st place among graduation projects, College of Economics, Management & Business Technology, ERU. The metrics below come from real test data, before any synthetic data was added. Later scores are left out on purpose: those test sets contained synthetic fraud, which inflates the numbers.",
      lesson: "Next time: generate synthetic data from the training split only, and evaluate on real transactions.",
      technologies: ["Python", "XGBoost", "LSTM", "Autoencoder", "CTGAN", "LangChain", "FAISS", "Gemini API", "Streamlit"],
      githubUrl: `${GH}/FRAUDX-Intelligent-Credit-Card-Fraud-Detection`,
      metrics: [
        { label: "Recall", value: "0.81", context: EU },
        { label: "Precision", value: "0.92", context: EU },
        { label: "F1", value: "0.86", context: EU },
        { label: "ROC-AUC", value: "0.974", context: EU },
        { label: "Recall", value: "0.77", context: SIM },
        { label: "Precision", value: "0.95", context: SIM },
        { label: "F1", value: "0.85", context: SIM },
        { label: "ROC-AUC", value: "0.996", context: SIM },
        { label: "Recall", value: "0.78", context: LSTM_EU },
        { label: "F1", value: "0.81", context: LSTM_EU },
        { label: "ROC-AUC", value: "0.972", context: LSTM_EU },
      ],
      order: 0,
    },
  },
  {
    slug: "mini-rag",
    publish: true,
    data: {
      title: "Mini-RAG",
      category: "ai_engineering",
      status: "in_progress",
      summary:
        "A course-guided RAG backend with FastAPI and MongoDB that I'm building to learn retrieval-augmented generation end to end.",
      technologies: ["Python", "FastAPI", "MongoDB", "RAG"],
      githubUrl: `${GH}/Mini-RAG`,
      featured: true,
      order: 1,
    },
  },
  {
    slug: "resume-categorization",
    publish: true,
    data: {
      title: "Resume Categorization",
      category: "ai_engineering",
      status: "completed",
      summary:
        "An NLP classifier that sorts resumes into 25 job categories, with a Streamlit app that reads PDF, DOCX and TXT files.",
      solution:
        "TF-IDF features, compared across KNN, SVC, random forest, an ensemble, an MLP, and RNN, LSTM and BiLSTM networks.",
      technologies: ["Python", "scikit-learn", "TensorFlow/Keras", "NLTK", "TF-IDF", "Streamlit"],
      githubUrl: `${GH}/Resume-categorizing`,
      featured: true,
      order: 2,
    },
  },
  {
    slug: "cv-scoring",
    publish: true,
    data: {
      title: "CV-Scoring",
      category: "ai_engineering",
      status: "completed",
      summary: "A Streamlit app where an ML model classifies the major of a CV and recommends matching jobs.",
      technologies: ["Python", "scikit-learn", "Streamlit"],
      githubUrl: `${GH}/CV-Scoring`,
      order: 3,
    },
  },
  {
    slug: "predictive-health-nhanes",
    publish: true,
    data: {
      title: "Predictive Health (NHANES)",
      category: "data_analytics",
      status: "completed",
      summary:
        "Statistical and predictive modeling of health indicators from the NHANES dataset, using OLS, WLS and logistic regression with diagnostics.",
      technologies: ["Python", "statsmodels", "Regression"],
      githubUrl: `${GH}/predictive-health-nhanes`,
      order: 4,
    },
  },
  {
    slug: "birth-weight-modeling",
    publish: true,
    data: {
      title: "Birth-Weight Modeling",
      category: "data_analytics",
      status: "completed",
      summary: "Modeling birth weight from pregnancy data with a log-transformed weighted least squares regression.",
      technologies: ["Regression", "WLS"],
      githubUrl: `${GH}/pregnancy-data-analysis`,
      metrics: [{ label: "R²", value: "0.47", context: "Log-transformed WLS model" }],
      order: 5,
    },
  },
  {
    slug: "power-bi-dashboards",
    publish: true,
    data: {
      title: "Power BI Dashboards",
      category: "data_analytics",
      status: "completed",
      summary: "Three interactive dashboards built with Power BI, Power Query and Power Pivot, as a collaborative student project.",
      technologies: ["Power BI", "Power Query", "Power Pivot", "Excel"],
      githubUrl: `${GH}/Dashboard`,
      featured: true,
      order: 6,
    },
  },
  {
    slug: "predicting-plane-delays",
    publish: false, // material not confirmed yet
    data: {
      title: "Predicting Plane Delays with ML",
      category: "data_analytics",
      status: "completed",
      summary:
        "Predicting flight delays with machine learning, presented at the Cairo University Statistics Conference, where we were the youngest team.",
      technologies: ["Machine learning"],
      order: 8,
    },
  },
];
