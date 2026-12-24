import { ArrowDown, ArrowUpRight } from "lucide-react";

function Button({
  children,
  href,
  variant = "primary",
  icon = "up",
  className = "",
  ...props
}) {
  const Icon = icon === "down" ? ArrowDown : ArrowUpRight;
  const classes = ["button", `button--${variant}`, className]
    .filter(Boolean)
    .join(" ");

  return (
    <a className={classes} href={href} {...props}>
      <span>{children}</span>
      <Icon aria-hidden="true" size={16} strokeWidth={1.7} />
    </a>
  );
}

export default Button;
