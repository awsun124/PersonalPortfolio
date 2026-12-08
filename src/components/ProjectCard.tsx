import { Link } from "react-router-dom";
import type { ProjectSummary } from "@/data/projects";

type ProjectCardProps = {
  project: ProjectSummary;
  index: number;
};

const ProjectCard = ({ project, index }: ProjectCardProps) => (
  <Link
    viewTransition
    to={`/project/${project.id}`}
    className={`project-gallery-card flex min-w-0 flex-col animate-slide-up stagger-${Math.min(index + 1, 3)}`}
  >
    <span className="gallery-frame-hanger" aria-hidden="true" />
    <div className="project-card-mat flex flex-1 flex-col p-5 sm:p-6">
      <p className="mb-2 text-sm text-accent">{project.category} • {project.year}</p>
      <h3 className="mb-4 text-xl font-bold text-foreground sm:text-2xl">{project.title}</h3>
      <p className="mt-auto text-muted-foreground">View project →</p>
    </div>
  </Link>
);

export default ProjectCard;
