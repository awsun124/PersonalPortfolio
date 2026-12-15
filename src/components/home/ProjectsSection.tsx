import { useEffect, useRef, useState } from "react";
import ProjectCard from "@/components/ProjectCard";
import { projects } from "@/data/projects";

const ProjectsSection = () => {
  const heading = useRef<HTMLDivElement>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (!heading.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setRevealed(true);
      observer.disconnect();
    });
    observer.observe(heading.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section id="projects" className="scroll-mt-10 lg:scroll-mt-[-2.5rem] pt-[3.75rem] pb-12 md:pt-[4.25rem]">
      <div className={revealed ? "animate-slide-up" : ""}>
        <div ref={heading} className="flex items-center justify-between mb-12">
          <h2 className="room-title-plaque text-4xl md:text-5xl font-bold tracking-tight text-foreground">
            Projects
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default ProjectsSection;
