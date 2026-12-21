/**
 * First drafts of the 12 journey chapters, written from docs/discovery/2026-12-09-story-notes.md
 * (Ahmed's own telling) on 2026-12-20. They are seeded as DRAFTS: Ahmed reads, edits and
 * publishes each chapter himself. Rules kept: the surgery is one passing clause with no
 * medical detail; no military wording; nothing beyond what he told us.
 * Updated 2026-12-20: face recognition was in the Machine Learning course, 2023; the datathon is
 * mentioned without a date (he helped organize it after graduating).
 */
export type ChapterDraft = { slug: string; yearLabel: string; summary: string; body: string[] };

export const chapterDrafts: ChapterDraft[] = [
  {
    slug: "prologue",
    yearLabel: "",
    summary:
      "Every lantern on this map is a moment that changed how I think. None of them is a straight line, and that's the point. I'm not trying to be the best in the room, just better than I was yesterday.",
    body: [
      "This is the story of how a Business Analytics student found his way into AI engineering: not in one leap, but one lantern at a time.",
      "Some lanterns are wins. Some are detours. A few are moments where I didn't understand what I was doing and did it anyway. Each one taught me something I still use.",
      "If you only have a minute, scroll through the lanterns. If you have more, open any chapter and read the whole page.",
    ],
  },
  {
    slug: "the-detour",
    yearLabel: "2021",
    summary:
      "I had another path planned after high school. Life redirected me, and I started university right after a surgery, still recovering. I could have gone back to the old plan. Instead I stayed with what I'd discovered I loved: data, numbers and building things.",
    body: [
      "After high school, I had a different plan. It didn't happen the way I expected.",
      "I started university right after a surgery, still recovering. Showing up every day was my first challenge at college, and I'm glad I didn't skip it.",
      "When the chance came to go back to the old plan, I chose not to. I had found something I enjoyed more than I expected: the Business Analytics program at the Egyptian Russian University, in its very first cohort.",
      "That was the first time I chose the path I was curious about over the one I was supposed to take. It wouldn't be the last.",
    ],
  },
  {
    slug: "one-loop",
    yearLabel: "First year",
    summary:
      "In a C++ exam, everyone printed the star pattern with nested loops. I knew that answer, but I wanted to try it with a single loop. My professor said it wouldn't run and took the marks. I said I'd accept failing if it didn't. He typed it in exactly as written, and it ran.",
    body: [
      "My first programming course was C++, and I loved the challenges our professors gave us.",
      "In one exam there was a classic question: print a star pattern. Everyone solves it with nested loops, and I knew that answer too. But I wanted to see if I could do it with a single for loop.",
      "My professor looked at it and said it wouldn't work, and took the marks off. I told him I'd accept failing the whole course if the code didn't run. He typed it in exactly as I'd written it, without changing a single character, and it ran correctly. He gave the marks back.",
      "Along the way I also collected about eight bonus points from our teaching assistant, a quarter of a point at a time.",
      "That exam taught me something I still believe: when you're confident in your reasoning, test it, don't just argue it.",
    ],
  },
  {
    slug: "we-didnt-understand-it-but-we-did-it",
    yearLabel: "2023",
    summary:
      "My first contact with machine learning was a face-recognition project in our Machine Learning course. Honestly, we barely understood it. We followed a YouTube tutorial, got stuck on things we couldn't explain yet, and kept going until it worked.",
    body: [
      "My first real contact with machine learning came through a team project in our Machine Learning course in 2023: face recognition.",
      "We barely understood how it worked. We learned from a YouTube tutorial, hit errors we couldn't explain, and worked through a lot of things before we understood them.",
      "But it worked in the end, and I learned that you don't always need to understand everything before you start. Sometimes understanding comes from doing.",
      "That's still how I learn: build first, then go back and make sure I really know why it works.",
    ],
  },
  {
    slug: "finding-my-voice",
    yearLabel: "2022–2024",
    summary:
      "Outside the classroom I found another side of me. In a brand-new Entrepreneurship Club I edited videos, filmed events and ran marketing. Later, in the University Youth Parliament, I learned to stand up and speak for an idea.",
    body: [
      "University wasn't only code and statistics for me.",
      "When a new Entrepreneurship Club started, I joined as a video editor and videographer, and later became its marketing manager. I learned how to tell a story with a camera, and how to get people to care about an event.",
      "Then I joined the University Youth Parliament, where I learned something harder: standing up, organizing my thoughts, and speaking for an idea in front of people.",
      "Both still help me today, whenever I explain a model to someone who has never trained one.",
    ],
  },
  {
    slug: "one-penalty-away",
    yearLabel: "October 2023",
    summary:
      "At the Egyptian Collegiate Programming Contest, our team finished 64th in Egypt and second in our university, one penalty behind first place. Close enough to sting, and close enough to know we could get there.",
    body: [
      "In October 2023 our team competed in the Egyptian Collegiate Programming Contest (ECPC), solving algorithm problems in C++ against the clock.",
      "We finished 64th in Egypt and second in our university, one penalty behind first place.",
      "One penalty. It stung a little, but it showed me how small the gap between second and first can be, and how much the details matter when you're under pressure.",
    ],
  },
  {
    slug: "first-steps",
    yearLabel: "2023–2024",
    summary:
      "My first steps outside university: business intelligence at ACT, financial analysis with SAP at EgyptAir, and a cloud-native internship at Vodafone with OpenShift, Linux and Docker. Three very different places, one lesson: real data is messier than course data.",
    body: [
      "In the summer of 2023 I joined ACT as a Business Intelligence intern. It was my first time seeing how data turns into reports that people actually rely on.",
      "In 2024 I trained in financial analysis at EgyptAir, working with SAP and airline financial data.",
      "Right after that, I joined Vodafone as a Cloud Native intern and got hands-on with OpenShift, Linux, Docker and VMware.",
      "Three very different places taught me the same thing: real-world data and real-world systems are messier than anything in a course, and that's exactly what makes them interesting.",
    ],
  },
  {
    slug: "first-flight",
    yearLabel: "October 2024",
    summary:
      "My first time on a plane took me to Russia, to the International Olympiad of Financial Security: about 600 participants from 36 countries. I met people I'd never have met otherwise, and came home with a gold medal in Economics.",
    body: [
      "In autumn 2024 I flew for the first time in my life, to Russia, for the International Olympiad of Financial Security.",
      "There were about 600 participants from 36 countries. I met people from places I had only seen on maps and lived experiences I'd never had before.",
      "I came home with a gold medal in Economics, and with the feeling that the world is much bigger, and much closer, than I thought.",
    ],
  },
  {
    slug: "the-graduation-year",
    yearLabel: "2024–2025",
    summary:
      "Our graduation idea was accepted at the seminar, and we spent a year building FRAUDX, a fraud-detection system with a RAG chatbot. It won first place among our faculty's graduation projects, and our systematic review was published through IEEE ICCA 2025.",
    body: [
      "Our graduation year started with an idea accepted at the seminar, and turned into a year of building FRAUDX: a system that detects credit-card fraud with machine-learning and deep-learning models, and explains its decisions through a RAG chatbot on the Gemini API.",
      "We were a team of four: Gannatullah Gouda, Abdelrahman Mahmoud, Ali Mohamed Ali and me. We worked on it together, in every phase. Our supervisors, Dr. Shady A. Abdelmoneim and Dr. Asmaa F. Hassan, guided us the whole way.",
      "FRAUDX won first place among the graduation projects of the College of Economics, Management & Business Technology. Alongside it, we co-authored a systematic review of machine learning and deep learning for credit-card fraud detection, covering 77 studies, published through IEEE ICCA 2025.",
      "I loved this team and these professors. This chapter belongs to all of them.",
    ],
  },
  {
    slug: "still-part-of-it",
    yearLabel: "After graduating",
    summary:
      "Graduating didn't end my connection with the university. I'm still close to my professors, still invited to their events, and after graduating I helped organize the university's datathon.",
    body: [
      "Graduating didn't mean leaving.",
      "I'm still close to my professors. They invite me to events, and sometimes I work with the university.",
      "After graduating, I helped organize the ERU datathon, so the students after us could get the kind of hands-on challenge that shaped me.",
    ],
  },
  {
    slug: "back-at-the-desk",
    yearLabel: "December 2026",
    summary:
      "After completing my national service, I'm back at my desk. I'm building Mini-RAG, a retrieval-augmented generation backend with FastAPI and MongoDB, still learning and still trying, one lesson at a time.",
    body: [
      "After completing my national service, I'm back where I like to be: at my desk, building.",
      "Right now I'm working on Mini-RAG, a course-guided retrieval-augmented generation backend with FastAPI and MongoDB. When I finish it, I plan to add an extension of my own and write about it in the journal.",
      "I'm still learning, still trying, and still a little better than I was yesterday.",
    ],
  },
  {
    slug: "epilogue",
    yearLabel: "",
    summary:
      "I love to work, and I love to learn. My father is happy when I learn something new, and happier when I work. The next chapter is the one I'm working toward, and it could be written with your team.",
    body: [
      "If there's one thing that runs through every lantern on this map, it's that I enjoy the work itself: learning something new, getting stuck, and figuring it out.",
      "My father is happy when I learn something new, and happier when I work.",
      "The next chapter is the one I'm working toward: a role where I can keep learning and build things that matter, with a team I can learn from.",
      "If that sounds like your team, let's grab a coffee.",
    ],
  },
];
