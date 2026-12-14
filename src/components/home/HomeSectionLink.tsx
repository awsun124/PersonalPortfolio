import { Link, useLocation, type LinkProps } from "react-router-dom";

type HomeSectionLinkProps = Omit<LinkProps, "to" | "viewTransition"> & { section: string };

export default function HomeSectionLink({ section, onClick, ...props }: HomeSectionLinkProps) {
  const { pathname, hash } = useLocation();
  const nextHash = `#${section}`;

  return (
    <Link {...props} to={`/${nextHash}`} viewTransition={pathname !== "/"} onClick={(event) => {
      onClick?.(event);
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey
        || event.altKey || (props.target && props.target !== "_self") || pathname !== "/" || hash !== nextHash) return;

      const target = document.getElementById(section);
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView();
    }} />
  );
}
