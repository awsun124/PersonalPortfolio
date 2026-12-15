import ProjectPage from "@/components/projects/ProjectPage";

const experiences = [
  {
    role: "Research Assistant",
    organization: "Duke University",
    dates: "Oct 2026–Present",
    description: "Build and validate Python data pipelines for a regional digital twin.",
  },
  {
    role: "Software Engineering Intern",
    organization: "Aspida",
    dates: "May–Jul 2026",
    description: "Built an AI assistant with retrieval-backed responses and type-safe API integrations.",
  },
  {
    role: "Data Analyst",
    organization: "Duke Impact Investing Group",
    dates: "Feb 2026–Present",
    description: "Analyze data and automate workflows for client projects.",
  },
  {
    role: "Product Development Intern",
    organization: "SportsMEDIA Technology",
    dates: "Jan–May 2026",
    description: "Developed Postman requests from API specifications, validated REST APIs in Postman and Swagger, and ran regression tests for live sports web applications.",
  },
  {
    role: "Computational Science Student Researcher",
    organization: "NCSSM",
    dates: "2023–2025",
    description: "Built video analysis tools and used statistical modeling to predict soccer penalty-kick direction.",
  },
];

const ExperiencePage = () => (
  <ProjectPage title="Experience">
    <ul className="max-w-3xl divide-y divide-border border-y border-border">
      {experiences.map(({ role, organization, dates, description }) => (
        <li key={organization} className="py-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1">
            <h2 className="text-lg font-semibold text-foreground">{role} <span className="text-muted-foreground">· {organization}</span></h2>
            <span className="text-sm text-muted-foreground">{dates}</span>
          </div>
          <p className="mt-2 text-muted-foreground">{description}</p>
        </li>
      ))}
    </ul>
  </ProjectPage>
);

export default ExperiencePage;
